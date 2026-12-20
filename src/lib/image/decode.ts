import { keptSize } from './layout';

/** Raw photo files: up to 50 MB, which covers a 48 MP ProRAW-free HEIC/JPEG. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', '']);

export class PhotoError extends Error {
  constructor(public readonly code: 'file_type_unsupported' | 'file_too_large' | 'image_decode_failed', message: string) {
    super(message);
  }
}

/**
 * Reads a photo into a canvas the tool owns, at most MAX_KEPT_SIDE on its
 * long edge. The browser applies the EXIF orientation while decoding, so a
 * portrait taken on an iPhone stands upright; nothing else from the file —
 * location, camera, timestamps — survives into the canvas.
 *
 * The object URL exists only for the length of the decode.
 */
export async function decodePhoto(file: File): Promise<HTMLCanvasElement> {
  if (file.size > MAX_FILE_BYTES) {
    throw new PhotoError('file_too_large', 'This photo is larger than 50 MB. Export a smaller copy and try again.');
  }
  // Some systems report HEIC with an empty type; the decoder decides then.
  if (!ACCEPTED.has(file.type)) {
    throw new PhotoError('file_type_unsupported', 'Choose a JPEG, PNG, WebP or HEIC photo.');
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    img.decoding = 'async';
    img.src = url;
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    const heic = /\.(heic|heif)$/i.test(file.name) || file.type.startsWith('image/hei');
    throw new PhotoError('image_decode_failed', heic
      ? 'This browser cannot open HEIC photos. Safari can; elsewhere, save the photo as JPEG first.'
      : 'This file could not be opened as a photo.');
  }
  URL.revokeObjectURL(url);
  const { width, height } = keptSize(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new PhotoError('image_decode_failed', 'This browser could not prepare the photo.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  img.src = '';
  return canvas;
}
