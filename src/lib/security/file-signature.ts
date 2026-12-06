/**
 * Magic-byte file signature verifier.
 * Prevents extension or Content-Type header spoofing during avatar and verification uploads.
 */

const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

function startsWithBytes(bytes: Uint8Array, expected: number[], offset = 0): boolean {
  if (bytes.length < offset + expected.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    if (bytes[offset + i] !== expected[i]) return false;
  }
  return true;
}

export function verifyFileMagicBytes(buffer: ArrayBuffer | Uint8Array, mimeType: string): boolean {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  switch (mimeType) {
    case 'image/jpeg':
      return startsWithBytes(bytes, JPEG_MAGIC);
    case 'image/png':
      return startsWithBytes(bytes, PNG_MAGIC);
    case 'image/webp':
      // RIFF....WEBP
      return (
        startsWithBytes(bytes, [0x52, 0x49, 0x46, 0x46], 0) &&
        startsWithBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)
      );
    case 'application/pdf':
      return startsWithBytes(bytes, PDF_MAGIC);
    default:
      return false;
  }
}
