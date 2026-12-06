import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ProductCategory } from '../../../core/models';
import { CategoryService } from '../../../core/services/category.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-admin-categories',
  templateUrl: './admin-categories.component.html'
})
export class AdminCategoriesComponent implements OnInit {
  categories: ProductCategory[] = [];
  loading = true;
  saving = false;
  uploading = false;
  editingCategory: ProductCategory | null = null;
  uploadedStoragePath: string | null = null;

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    slug: ['', [Validators.required]],
    description: [''],
    image_url: [''],
    is_active: [true],
    display_order: [0]
  });

  constructor(
    private readonly categoryService: CategoryService,
    private readonly notifications: NotificationService,
    private readonly fb: FormBuilder
  ) {}

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    try {
      this.categories = await this.categoryService.getCategories(true);
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.loading = false;
    }
  }

  edit(cat: ProductCategory): void {
    this.editingCategory = cat;
    this.uploadedStoragePath = cat.storage_path ?? null;
    this.form.patchValue({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
      image_url: cat.image_url ?? '',
      is_active: cat.is_active,
      display_order: cat.display_order
    });
  }

  resetForm(): void {
    this.editingCategory = null;
    this.uploadedStoragePath = null;
    this.form.reset({
      name: '',
      slug: '',
      description: '',
      image_url: '',
      is_active: true,
      display_order: this.categories.length + 1
    });
  }

  syncSlug(): void {
    if (this.editingCategory) {
      return;
    }
    const name = this.form.controls.name.value ?? '';
    this.form.patchValue({
      slug: name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
    });
  }

  async onImageSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    this.uploading = true;
    try {
      const res = await this.categoryService.uploadCategoryImage(file);
      this.uploadedStoragePath = res.storagePath;
      this.form.patchValue({ image_url: res.publicUrl });
      this.notifications.success('Category image uploaded.');
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.uploading = false;
      input.value = '';
    }
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    try {
      const v = this.form.getRawValue();
      await this.categoryService.saveCategory({
        id: this.editingCategory?.id,
        name: v.name ?? '',
        slug: v.slug ?? '',
        description: v.description || null,
        image_url: v.image_url || null,
        storage_path: this.uploadedStoragePath,
        is_active: Boolean(v.is_active),
        display_order: Number(v.display_order) || 0
      });
      this.notifications.success('Category saved.');
      this.resetForm();
      await this.load();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    } finally {
      this.saving = false;
    }
  }

  async deleteCategory(cat: ProductCategory): Promise<void> {
    try {
      const inUse = await this.categoryService.getCategoryProductCount(cat.id);
      if (inUse > 0) {
        const confirmDetach = confirm(
          `"${cat.name}" has ${inUse} associated product(s). Detach those products (set Uncategorized) and delete this category?`
        );
        if (!confirmDetach) {
          return;
        }
        await this.categoryService.deleteCategory(cat.id, null);
      } else {
        if (!confirm(`Delete category "${cat.name}"?`)) {
          return;
        }
        await this.categoryService.deleteCategory(cat.id);
      }
      this.notifications.success('Category deleted.');
      await this.load();
    } catch (err) {
      this.notifications.error(this.notifications.extractErrorMessage(err));
    }
  }
}
