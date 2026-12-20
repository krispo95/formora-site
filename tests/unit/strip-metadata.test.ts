import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { stripJpeg, stripPng } from '../../src/lib/export/strip-metadata';

function chunk(type: string, data: number[]): number[] {
  const len = data.length;
  return [(len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255, ...[...type].map((c) => c.charCodeAt(0)), ...data, 0, 0, 0, 0];
}
const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

describe('metadata stripping', () => {
  it('drops eXIf and text chunks from a PNG and keeps the image', () => {
    const png = new Uint8Array([...SIG, ...chunk('IHDR', Array(13).fill(1)), ...chunk('eXIf', [9, 9, 9]), ...chunk('tEXt', [65, 66]), ...chunk('IDAT', [7, 7]), ...chunk('IEND', [])]);
    const out = Buffer.from(stripPng(png)).toString('latin1');
    expect(out).toContain('IHDR');
    expect(out).toContain('IDAT');
    expect(out).toContain('IEND');
    expect(out).not.toContain('eXIf');
    expect(out).not.toContain('tEXt');
  });

  it('drops EXIF (and GPS) from a real camera-style JPEG', () => {
    const jpeg = new Uint8Array(readFileSync('tests/fixtures/SECRET-PHOTO-9f3k.jpg'));
    expect(Buffer.from(jpeg).toString('latin1')).toContain('SECRETCAM');
    const out = stripJpeg(jpeg);
    const text = Buffer.from(out).toString('latin1');
    expect(text).not.toContain('Exif');
    expect(text).not.toContain('SECRETCAM');
    expect(out[0]).toBe(0xff);
    expect(out[1]).toBe(0xd8);
    expect(out.at(-2)).toBe(0xff);
    expect(out.at(-1)).toBe(0xd9);
  });

  it('leaves anything that is not a PNG or JPEG untouched', () => {
    const junk = new Uint8Array([1, 2, 3]);
    expect(stripPng(junk)).toBe(junk);
    expect(stripJpeg(junk)).toBe(junk);
  });
});
