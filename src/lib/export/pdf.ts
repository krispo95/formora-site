/**
 * A minimal PDF writer, enough for the tools' printouts: vector text and
 * lines in the standard Helvetica fonts, and JPEG images.
 *
 * Why not a library: the documents are a page of ruled lines or one
 * picture, the libraries that do this weigh more than the rest of a tool
 * page together, and the standard fonts need nothing embedded — every PDF
 * reader has them. They only cover Western European text, so anything a
 * person types (which may be Cyrillic) goes into a PDF as part of a
 * rendered image instead, never as PDF text.
 */

export type FontName = 'regular' | 'bold';

export interface PdfText {
  kind: 'text';
  x: number;
  /** Baseline, measured from the top of the page. */
  y: number;
  text: string;
  size: number;
  font?: FontName;
  align?: 'left' | 'center' | 'right';
  /** 0 = black, 1 = white. */
  gray?: number;
}
export interface PdfLine { kind: 'line'; x1: number; y1: number; x2: number; y2: number; width: number; gray?: number }
export interface PdfRect { kind: 'rect'; x: number; y: number; w: number; h: number; fillGray: number }
export interface PdfImage { kind: 'image'; x: number; y: number; w: number; h: number; image: number }
export type PdfItem = PdfText | PdfLine | PdfRect | PdfImage;

/** A page in points (1/72 in), with items positioned from its top-left corner. */
export interface PdfPage { width: number; height: number; items: PdfItem[] }

export interface JpegImage { bytes: Uint8Array; width: number; height: number }

export const PAPER = {
  a4: { width: 595.28, height: 841.89, label: 'A4' },
  letter: { width: 612, height: 792, label: 'US Letter' },
} as const;
export type PaperId = keyof typeof PAPER;

// Advance widths of Helvetica and Helvetica-Bold (per 1000 em) for
// U+0020…U+007E, from the fonts' standard AFM metrics.
const HELVETICA = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const HELVETICA_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];

/** The few non-ASCII characters the printouts use, in WinAnsiEncoding. */
const WIN_ANSI: Record<string, { code: number; width: number }> = {
  '–': { code: 0x96, width: 556 },
  '—': { code: 0x97, width: 1000 },
  '’': { code: 0x92, width: 222 },
  '·': { code: 0xb7, width: 278 },
  '•': { code: 0x95, width: 350 },
  '×': { code: 0xd7, width: 584 },
};

/** Width of `text` in points; characters the fonts lack count as a wide glyph. */
export function textWidth(text: string, size: number, font: FontName = 'regular'): number {
  const table = font === 'bold' ? HELVETICA_BOLD : HELVETICA;
  let units = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    units += code >= 32 && code <= 126 ? table[code - 32]! : (WIN_ANSI[ch]?.width ?? 1000);
  }
  return (units * size) / 1000;
}

/** A PDF literal string; anything outside WinAnsi becomes "?". */
function pdfString(text: string): string {
  let out = '(';
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (ch === '(' || ch === ')' || ch === '\\') out += `\\${ch}`;
    else if (code >= 32 && code <= 126) out += ch;
    else if (WIN_ANSI[ch]) out += `\\${WIN_ANSI[ch]!.code.toString(8)}`;
    else out += '?';
  }
  return `${out})`;
}

const n = (v: number) => (Math.round(v * 100) / 100).toString();

function contentStream(page: PdfPage): string {
  const ops: string[] = [];
  const flip = (y: number) => page.height - y;
  for (const item of page.items) {
    switch (item.kind) {
      case 'rect':
        ops.push(`${n(item.fillGray)} g ${n(item.x)} ${n(flip(item.y + item.h))} ${n(item.w)} ${n(item.h)} re f`);
        break;
      case 'line':
        ops.push(`${n(item.gray ?? 0)} G ${n(item.width)} w ${n(item.x1)} ${n(flip(item.y1))} m ${n(item.x2)} ${n(flip(item.y2))} l S`);
        break;
      case 'text': {
        const font = item.font ?? 'regular';
        const w = textWidth(item.text, item.size, font);
        const x = item.align === 'center' ? item.x - w / 2 : item.align === 'right' ? item.x - w : item.x;
        ops.push(`${n(item.gray ?? 0)} g BT /${font === 'bold' ? 'F2' : 'F1'} ${n(item.size)} Tf ${n(x)} ${n(flip(item.y))} Td ${pdfString(item.text)} Tj ET`);
        break;
      }
      case 'image':
        ops.push(`q ${n(item.w)} 0 0 ${n(item.h)} ${n(item.x)} ${n(flip(item.y + item.h))} cm /Im${item.image} Do Q`);
        break;
    }
  }
  return ops.join('\n');
}

/** Assembles the document; the result is a complete, valid PDF file. */
export function buildPdf(pages: readonly PdfPage[], images: readonly JpegImage[] = [], title = 'Formora'): Uint8Array<ArrayBuffer> {
  const ascii = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (bytes: Uint8Array) => { chunks.push(bytes); length += bytes.length; };
  const write = (s: string) => push(ascii.encode(s));

  // Object numbers: 1 catalog, 2 page tree, 3–4 fonts, 5 info, then images, then a page and its content per page.
  const firstImage = 6;
  const firstPage = firstImage + images.length;
  const pageObj = (i: number) => firstPage + i * 2;
  const total = firstPage + pages.length * 2 - 1;

  const object = (num: number, body: string | (() => void)) => {
    offsets[num] = length;
    write(`${num} 0 obj\n`);
    if (typeof body === 'string') write(body); else body();
    write('\nendobj\n');
  };

  write('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pageObj(i)} 0 R`).join(' ')}] >>`);
  object(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  object(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  object(5, `<< /Title ${pdfString(title)} /Producer (Formora web tools) >>`);
  images.forEach((img, i) => {
    object(firstImage + i, () => {
      write(`<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`);
      push(img.bytes);
      write('\nendstream');
    });
  });
  pages.forEach((page, i) => {
    const used = [...new Set(page.items.flatMap((it) => (it.kind === 'image' ? [it.image] : [])))];
    const xobjects = used.length ? ` /XObject << ${used.map((k) => `/Im${k} ${firstImage + k} 0 R`).join(' ')} >>` : '';
    object(pageObj(i), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(page.width)} ${n(page.height)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xobjects} >> /Contents ${pageObj(i) + 1} 0 R >>`);
    const stream = contentStream(page);
    object(pageObj(i) + 1, `<< /Length ${ascii.encode(stream).length} >>\nstream\n${stream}\nendstream`);
  });

  const xref = length;
  write(`xref\n0 ${total + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= total; i++) write(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  write(`trailer\n<< /Size ${total + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(new ArrayBuffer(length));
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}
