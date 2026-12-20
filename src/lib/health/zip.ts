/**
 * Just enough ZIP to read one file out of an Apple Health export.zip in the
 * browser. Nothing is extracted to disk and nothing but the chosen entry is
 * decompressed, so path traversal has nowhere to go; the declared size, the
 * compression ratio and the bytes actually produced are all checked, so a
 * zip bomb stops at the limit instead of at the end of memory.
 */

export class ZipError extends Error {
  constructor(readonly code: 'not_zip' | 'no_export' | 'encrypted' | 'unsupported' | 'too_large' | 'suspicious', message: string) {
    super(message);
  }
}

export interface ZipEntry {
  name: string;
  method: number;
  flags: number;
  compressedSize: number;
  uncompressedSize: number;
  localOffset: number;
}

const EOCD = 0x06054b50;
const ZIP64_LOCATOR = 0x07064b50;
const ZIP64_EOCD = 0x06064b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
/** Enough for an export with years of workout routes; a central directory is small. */
const MAX_ENTRIES = 200_000;
const MAX_DIRECTORY_BYTES = 32 * 1024 * 1024;
/** Health XML compresses well, but not this well; beyond it the archive is lying about something. */
export const MAX_RATIO = 200;

async function bytes(blob: Blob, start: number, end: number): Promise<DataView> {
  return new DataView(await blob.slice(start, end).arrayBuffer());
}

const u64 = (view: DataView, at: number) => view.getUint32(at, true) + view.getUint32(at + 4, true) * 2 ** 32;

export async function readDirectory(blob: Blob): Promise<ZipEntry[]> {
  const tailStart = Math.max(0, blob.size - (65_535 + 22));
  const tail = await bytes(blob, tailStart, blob.size);
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === EOCD) { eocd = i; break; }
  }
  if (eocd < 0) throw new ZipError('not_zip', 'This is not a ZIP file, or it was cut short while downloading.');

  let count = tail.getUint16(eocd + 10, true);
  let size = tail.getUint32(eocd + 12, true);
  let offset = tail.getUint32(eocd + 16, true);
  if (count === 0xffff || size === 0xffffffff || offset === 0xffffffff) {
    const loc = eocd - 20;
    if (loc < 0 || tail.getUint32(loc, true) !== ZIP64_LOCATOR) throw new ZipError('not_zip', 'The ZIP directory is damaged.');
    const z64 = await bytes(blob, u64(tail, loc + 8), u64(tail, loc + 8) + 56);
    if (z64.getUint32(0, true) !== ZIP64_EOCD) throw new ZipError('not_zip', 'The ZIP directory is damaged.');
    count = u64(z64, 32);
    size = u64(z64, 40);
    offset = u64(z64, 48);
  }
  if (count > MAX_ENTRIES || size > MAX_DIRECTORY_BYTES || offset + size > blob.size) {
    throw new ZipError('suspicious', 'The ZIP directory is larger than any Health export would have.');
  }

  const dir = await bytes(blob, offset, offset + size);
  const decoder = new TextDecoder();
  const entries: ZipEntry[] = [];
  let at = 0;
  for (let n = 0; n < count; n++) {
    if (at + 46 > dir.byteLength || dir.getUint32(at, true) !== CENTRAL) throw new ZipError('not_zip', 'The ZIP directory is damaged.');
    const nameLength = dir.getUint16(at + 28, true);
    const extraLength = dir.getUint16(at + 30, true);
    const commentLength = dir.getUint16(at + 32, true);
    const entry: ZipEntry = {
      flags: dir.getUint16(at + 8, true),
      method: dir.getUint16(at + 10, true),
      compressedSize: dir.getUint32(at + 20, true),
      uncompressedSize: dir.getUint32(at + 24, true),
      localOffset: dir.getUint32(at + 42, true),
      name: decoder.decode(new Uint8Array(dir.buffer, dir.byteOffset + at + 46, nameLength)),
    };
    // ZIP64 sizes live in extra field 0x0001, in a fixed order, only for the fields that overflowed.
    let x = at + 46 + nameLength;
    const xEnd = x + extraLength;
    while (x + 4 <= xEnd) {
      const id = dir.getUint16(x, true);
      const len = dir.getUint16(x + 2, true);
      if (id === 0x0001) {
        let p = x + 4;
        if (entry.uncompressedSize === 0xffffffff) { entry.uncompressedSize = u64(dir, p); p += 8; }
        if (entry.compressedSize === 0xffffffff) { entry.compressedSize = u64(dir, p); p += 8; }
        if (entry.localOffset === 0xffffffff) { entry.localOffset = u64(dir, p); }
      }
      x += 4 + len;
    }
    entries.push(entry);
    at = xEnd + commentLength;
  }
  return entries;
}

/**
 * The one entry worth reading: the main XML file, at the top or one folder
 * down. Its name follows the phone's language (`export.xml`, `exportar.xml`
 * on a Portuguese iPhone), so it is picked by shape — the largest XML file
 * that is not the clinical-document export — and the reader then checks that
 * it really is Health data. Workout routes and ECG files are never opened.
 */
export function findExport(entries: readonly ZipEntry[]): ZipEntry {
  const candidates = entries.filter((e) => {
    const parts = e.name.split('/');
    const base = (parts[parts.length - 1] ?? '').toLowerCase();
    return base.endsWith('.xml') && !base.endsWith('_cda.xml') && parts.length <= 2 && !parts.includes('..') && !e.name.startsWith('/');
  });
  if (!candidates.length) throw new ZipError('no_export', 'This ZIP has no Health export in it. Use the ZIP the Health app makes, or the XML file from inside it.');
  return [...candidates].sort((a, b) => b.uncompressedSize - a.uncompressedSize)[0]!;
}

export function checkEntry(entry: ZipEntry, maxBytes: number): void {
  if (entry.flags & 0x1) throw new ZipError('encrypted', 'This ZIP is password-protected, so it cannot be read here.');
  if (entry.method !== 0 && entry.method !== 8) throw new ZipError('unsupported', 'This ZIP uses a compression method the browser cannot read.');
  if (entry.uncompressedSize > maxBytes) throw new ZipError('too_large', `export.xml is ${Math.round(entry.uncompressedSize / 1e6)} MB unpacked; the analyzer reads up to ${Math.round(maxBytes / 1e6)} MB.`);
  if (entry.compressedSize > 0 && entry.uncompressedSize / entry.compressedSize > MAX_RATIO) {
    throw new ZipError('suspicious', 'This ZIP claims a compression ratio no real export has, so it was not opened.');
  }
}

/**
 * The entry's bytes as a stream, with `onRead` told how many compressed
 * bytes have gone through. The stream errors as soon as it produces more
 * than `maxBytes`, whatever the archive declared.
 */
export async function openEntry(blob: Blob, entry: ZipEntry, maxBytes: number, onRead: (bytes: number) => void): Promise<ReadableStream<Uint8Array>> {
  const local = await bytes(blob, entry.localOffset, entry.localOffset + 30);
  if (local.byteLength < 30 || local.getUint32(0, true) !== LOCAL) throw new ZipError('not_zip', 'The ZIP is damaged where export.xml should start.');
  const start = entry.localOffset + 30 + local.getUint16(26, true) + local.getUint16(28, true);
  let read = 0;
  const counted = blob.slice(start, start + entry.compressedSize).stream().pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) { read += chunk.byteLength; onRead(read); controller.enqueue(chunk); },
  }));
  const raw = entry.method === 8 ? counted.pipeThrough(new DecompressionStream('deflate-raw') as unknown as TransformStream<Uint8Array, Uint8Array>) : counted;
  let produced = 0;
  return raw.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      produced += chunk.byteLength;
      if (produced > maxBytes) { controller.error(new ZipError('too_large', `export.xml unpacks to more than ${Math.round(maxBytes / 1e6)} MB; the analyzer stops there.`)); return; }
      controller.enqueue(chunk);
    },
  }));
}
