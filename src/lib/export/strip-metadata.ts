/**
 * Removes metadata from images the page encoded itself.
 *
 * A canvas has no EXIF to give, but Safari writes one anyway: its PNG and
 * JPEG encoders add a small EXIF block holding the image's own pixel size.
 * Nothing in it comes from the original photo, but "no metadata" should
 * mean none, so it goes, along with any text chunks.
 */

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** Ancillary chunks that can carry metadata. Everything else is kept. */
const PNG_DROP = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME']);

export function stripPng(bytes: Uint8Array): Uint8Array {
  if (!PNG_SIGNATURE.every((b, i) => bytes[i] === b)) return bytes;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const keep: Uint8Array[] = [bytes.subarray(0, 8)];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const end = offset + 12 + length;
    if (end > bytes.length) return bytes; // Malformed: hand back untouched rather than guess.
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (!PNG_DROP.has(type)) keep.push(bytes.subarray(offset, end));
    offset = end;
    if (type === 'IEND') break;
  }
  return concat(keep);
}

/**
 * Drops APP1 (EXIF/XMP), APP2–APP15 and COM segments from a JPEG, keeping
 * APP0 (JFIF) and everything from the start of scan onwards. ICC profiles
 * live in APP2; a canvas JPEG is sRGB, so losing it changes nothing.
 */
export function stripJpeg(bytes: Uint8Array): Uint8Array {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const keep: Uint8Array[] = [bytes.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return bytes;
    const marker = bytes[offset + 1]!;
    if (marker === 0xda) { keep.push(bytes.subarray(offset)); return concat(keep); } // SOS: image data to the end.
    const length = (bytes[offset + 2]! << 8) | bytes[offset + 3]!;
    const end = offset + 2 + length;
    if (end > bytes.length) return bytes;
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadata) keep.push(bytes.subarray(offset, end));
    offset = end;
  }
  return bytes;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export async function stripBlob(blob: Blob): Promise<Blob> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const clean = blob.type === 'image/png' ? stripPng(bytes) : blob.type === 'image/jpeg' ? stripJpeg(bytes) : bytes;
  return new Blob([clean as Uint8Array<ArrayBuffer>], { type: blob.type });
}
