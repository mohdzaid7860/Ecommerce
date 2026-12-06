import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

export interface UploadedFileResult {
  publicUrl: string;
  storagePath: string;
}

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/svg+xml'
];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MiB

// In-process promise queue replacing browser Navigator LockManager to prevent
// NavigatorLockAcquireTimeoutError across Zone.js tasks and multi-tab dev reloads.
const authLockQueues = new Map<string, Promise<unknown>>();
const inProcessAuthLock = async <R>(
  name: string,
  _acquireTimeout: number,
  fn: () => Promise<R>
): Promise<R> => {
  const previous = authLockQueues.get(name) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(() => fn());
  authLockQueues.set(name, current);
  try {
    return await current;
  } finally {
    if (authLockQueues.get(name) === current) {
      authLockQueues.delete(name);
    }
  }
};

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private readonly _client: SupabaseClient | null;
  readonly isConfigured: boolean;

  constructor() {
    const url = environment.supabaseUrl?.trim() ?? '';
    const key = environment.supabaseAnonKey?.trim() ?? '';

    this.isConfigured =
      url.startsWith('https://') &&
      !url.includes('YOUR_PROJECT_REF') &&
      key.length > 20 &&
      !key.includes('YOUR_SUPABASE');

    this._client = this.isConfigured
      ? createClient(url, key, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            lock: inProcessAuthLock
          }
        })
      : null;
  }

  get client(): SupabaseClient {
    if (!this._client) {
      throw new Error(
        'Supabase is not configured yet. Set supabaseUrl and supabaseAnonKey in src/environments/environment.ts.'
      );
    }
    return this._client;
  }

  getClientOrNull(): SupabaseClient | null {
    return this._client;
  }

  validateImageFile(file: File): void {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error(
        'Unsupported image format. Please upload JPG, PNG, WebP, AVIF, or SVG.'
      );
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('Image exceeds the 5 MB file size limit.');
    }
  }

  async uploadImage(folder: string, file: File): Promise<UploadedFileResult> {
    this.validateImageFile(file);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;
    const storagePath = `${folder}/${safeName}`;

    const { error } = await this.client.storage
      .from(environment.storageBucket)
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type
      });

    if (error) {
      throw new Error(`Image upload failed: ${error.message}`);
    }

    const { data } = this.client.storage
      .from(environment.storageBucket)
      .getPublicUrl(storagePath);

    return {
      publicUrl: data.publicUrl,
      storagePath
    };
  }

  async deleteStorageFile(storagePath: string): Promise<void> {
    if (!storagePath || !this._client) {
      return;
    }
    const { error } = await this._client.storage
      .from(environment.storageBucket)
      .remove([storagePath]);
    if (error) {
      throw new Error(`Failed to remove stored image: ${error.message}`);
    }
  }
}
