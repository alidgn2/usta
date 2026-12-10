import { supabase } from '@/lib/supabase';

const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const IMAGE_LIMIT = 5 * 1024 * 1024;
export function validImage(file: File): boolean { return Boolean(extensions[file.type]) && file.size > 0 && file.size <= IMAGE_LIMIT; }

export async function uploadImage(bucket: 'request-photos' | 'provider-logos', userId: string, file: File): Promise<string> {
  if (!validImage(file)) throw new Error('invalid_image');
  const path = `${userId}/${crypto.randomUUID()}.${extensions[file.type]}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

export async function removeImages(bucket: 'request-photos' | 'provider-logos', paths: string[]) {
  if (paths.length) await supabase.storage.from(bucket).remove(paths);
}

export function logoUrl(path?: string): string | undefined {
  return path ? supabase.storage.from('provider-logos').getPublicUrl(path).data.publicUrl : undefined;
}
