export const documentTypes = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;
export const documentLimit = 5 * 1024 * 1024;
export type DocumentMime = keyof typeof documentTypes;
export type Verification = 'pending' | 'verified' | 'rejected' | 'unverified';
export type DocumentFile = { bytes: ArrayBuffer; mime: DocumentMime; name: string };

export function identifyDocument(bytes: ArrayBuffer): DocumentMime | null {
  if (bytes.byteLength <= 12 || bytes.byteLength > documentLimit) return null;
  const head = new Uint8Array(bytes, 0, 12);
  const matches = (...values: number[]) => values.every((n, i) => head[i] === n);
  if (matches(0x25, 0x50, 0x44, 0x46, 0x2d)) return 'application/pdf';
  if (matches(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (matches(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10)) return 'image/png';
  if (matches(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...head.slice(8)) === 'WEBP') return 'image/webp';
  return null;
}

export function canSubmit(status?: string | null) {
  return status === 'unverified' || status === 'rejected';
}

export async function submitDocument(file: DocumentFile, path: string, actions: {
  upload: (path: string, file: DocumentFile) => Promise<void>;
  register: (path: string) => Promise<void>;
  remove: (path: string) => Promise<void>;
}) {
  if (identifyDocument(file.bytes) !== file.mime) throw Error('Invalid document');
  await actions.upload(path, file);
  try {
    await actions.register(path);
  } catch (error) {
    // Storage policy protects registered documents if the RPC response was lost.
    await actions.remove(path).catch(() => {});
    throw error;
  }
}
