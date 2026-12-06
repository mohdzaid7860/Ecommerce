import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import {
  Product,
  ProductCategory,
  ProductImage,
  ProductStatus
} from '../../../core/models';
import { CategoryService } from '../../../core/services/category.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';

@Component({
  selector: 'app-admin-products',
  templateUrl: './admin-products.component.html'
})
export class AdminProductsComponent implements OnInit {
  products: Product[] = [];
  categories: ProductCategory[] = [];
  loading = true;
  editorOpen = false;
  saving = false;
  uploadingImages = false;
  editingProduct: Product | null = null;
  productImages: ProductImage[] = [];

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    slug: ['', [Validators.required]],
    sku: ['', [Validators.required]],
    category_id: [''],
    short_description: [''],
    description: ['', [Validators.required]],
    price_inr: [0, [Validators.required, Validators.min(0)]],
    discount_price_inr: [null as number | null, [Validators.min(0)]],
    stock_quantity: [0, [Validators.required, Validators.min(0)]],
    status: ['draft' as ProductStatus, [Validators.required]],
    is_featured: [false],
    is_new_arrival: [false],
    dimensions: [''],
    edition_info: ['']
  });

  constructor(
    private readonly productService: ProductService,
    private readonly categoryService: CategoryService,
    private readonly notifications: NotificationService,
    private readonly fb: FormBuilder
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadAll();
  }

  async loadAll(): Promise<void> {
    this.loading = true;
    try {
      const [prods, cats] = await Promise.all([
        this.productService.getProducts({ includeUnpublished: true }),
        this.categoryService.getCategories(true)
      ]);
      this.products = prods;
      this.categories = cats;
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  openCreate(): void {
    this.editingProduct = null;
    this.productImages = [];
    this.editorOpen = true;
    this.form.reset({
      name: '',
      slug: '',
      sku: `AS-${Math.floor(100 + Math.random() * 900)}`,
      category_id: this.categories[0]?.id ?? '',
      short_description: '',
      description: '',
      price_inr: 1500,
      discount_price_inr: null,
      stock_quantity: 10,
      status: 'draft',
      is_featured: false,
      is_new_arrival: true,
      dimensions: '',
      edition_info: ''
    });
  }

  openEdit(product: Product): void {
    this.editingProduct = product;
    this.productImages = [...(product.images ?? [])];
    this.editorOpen = true;
    this.form.patchValue({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      category_id: product.category_id ?? '',
      short_description: product.short_description ?? '',
      description: product.description,
      price_inr: product.price_paise / 100,
      discount_price_inr:
        product.discount_price_paise !== null ? product.discount_price_paise / 100 : null,
      stock_quantity: product.stock_quantity,
      status: product.status,
      is_featured: product.is_featured,
      is_new_arrival: product.is_new_arrival,
      dimensions: product.dimensions ?? '',
      edition_info: product.edition_info ?? ''
    });
  }

  autoGenerateSlug(): void {
    const name = this.form.controls.name.value ?? '';
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!this.editingProduct) {
      this.form.patchValue({ slug });
    }
  }

  async saveProduct(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const pricePaise = Math.round((Number(v.price_inr) || 0) * 100);
    const discountPaise =
      v.discount_price_inr !== null && v.discount_price_inr !== undefined && Number(v.discount_price_inr) > 0
        ? Math.round(Number(v.discount_price_inr) * 100)
        : null;

    if (discountPaise !== null && discountPaise > pricePaise) {
      this.notifications.error('Discounted price cannot exceed regular price.');
      return;
    }

    this.saving = true;
    try {
      const saved = await this.productService.saveProduct({
        id: this.editingProduct?.id,
        category_id: v.category_id || null,
        name: v.name ?? '',
        slug: v.slug ?? '',
        sku: v.sku ?? '',
        short_description: v.short_description || null,
        description: v.description ?? '',
        price_paise: pricePaise,
        discount_price_paise: discountPaise,
        stock_quantity: Number(v.stock_quantity) || 0,
        status: v.status ?? 'draft',
        is_featured: Boolean(v.is_featured),
        is_new_arrival: Boolean(v.is_new_arrival),
        dimensions: v.dimensions || null,
        edition_info: v.edition_info || null
      });
      this.editingProduct = saved;
      this.productImages = [...(saved.images ?? [])];
      this.notifications.success('Product saved. You can now upload or reorder its images.');
      await this.loadAll();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.saving = false;
    }
  }

  async onFilesSelected(event: Event): Promise<void> {
    if (!this.editingProduct) {
      this.notifications.warning('Save the product details first before uploading images.');
      return;
    }

    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    if (files.length === 0) {
      return;
    }

    this.uploadingImages = true;
    try {
      for (let i = 0; i < files.length; i++) {
        const isFirst = this.productImages.length === 0 && i === 0;
        const img = await this.productService.uploadAndAttachProductImage(
          this.editingProduct.id,
          files[i],
          this.productImages.length,
          isFirst,
          this.editingProduct.name
        );
        this.productImages.push(img);
      }
      this.notifications.success(`${files.length} image(s) uploaded to Supabase Storage.`);
      await this.loadAll();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.uploadingImages = false;
      input.value = '';
    }
  }

  async setPrimaryImage(img: ProductImage): Promise<void> {
    if (!this.editingProduct) {
      return;
    }
    this.productImages = this.productImages.map((item) => ({
      ...item,
      is_primary: item.id === img.id
    }));
    try {
      await this.productService.updateProductImagesOrder(
        this.editingProduct.id,
        this.productImages
      );
      this.notifications.success('Primary image updated.');
      await this.loadAll();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async moveImage(index: number, delta: number): Promise<void> {
    if (!this.editingProduct) {
      return;
    }
    const target = index + delta;
    if (target < 0 || target >= this.productImages.length) {
      return;
    }
    const copy = [...this.productImages];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    this.productImages = copy;
    try {
      await this.productService.updateProductImagesOrder(this.editingProduct.id, copy);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async deleteImage(img: ProductImage): Promise<void> {
    try {
      await this.productService.deleteProductImage(img);
      this.productImages = this.productImages.filter((i) => i.id !== img.id);
      this.notifications.success('Image deleted.');
      await this.loadAll();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async togglePublish(product: Product): Promise<void> {
    const next: ProductStatus = product.status === 'published' ? 'draft' : 'published';
    try {
      await this.productService.togglePublishStatus(product.id, next);
      this.notifications.success(`"${product.name}" marked as ${next}.`);
      await this.loadAll();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }

  async deleteProduct(product: Product): Promise<void> {
    if (!confirm(`Delete "${product.name}" permanently?`)) {
      return;
    }
    try {
      await this.productService.deleteProduct(product.id);
      this.notifications.success('Product deleted.');
      await this.loadAll();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }
}
