import { HealthCollector, ALL_KINDS, type HealthResult, type Kind } from './collect';
import { XmlScanner } from './xml-scan';
import { checkEntry, findExport, openEntry, readDirectory, ZipError } from './zip';

/**
 * Reads an Apple Health export — the export.zip from the Health app or the
 * export.xml inside it — as a stream, keeping only what `HealthCollector`
 * allows. Runs in a worker on the page; nothing here touches the network.
 *
 * The limits are the starting values from the spec. Parsing streams, so
 * memory grows with the records kept, not with the file; the limits bound
 * how long a phone works before giving an answer.
 */
export const MAX_ZIP_BYTES = 100 * 1024 * 1024;
export const MAX_XML_BYTES = 300 * 1024 * 1024;

export type SourceKind = 'zip' | 'xml';

export interface ReadOptions {
  wanted?: ReadonlySet<Kind>;
  /** 0–1, how far through the file the reader is. */
  onProgress?: (fraction: number) => void;
  maxZipBytes?: number;
  maxXmlBytes?: number;
}

/** From the first bytes, not the file name: a renamed file is still what it is. */
export async function sniff(blob: Blob): Promise<SourceKind | 'csv' | null> {
  const head = new Uint8Array(await blob.slice(0, 512).arrayBuffer());
  if (head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04) return 'zip';
  const text = new TextDecoder().decode(head).replace(/^﻿/, '').trimStart();
  if (text.startsWith('<')) return 'xml';
  if (/^[^\0<]*[,;][^\0]*$/.test(text.split(/\r?\n/)[0] ?? '') && !text.includes('\0')) return 'csv';
  return null;
}

export async function readHealth(blob: Blob, kind: SourceKind, options: ReadOptions = {}): Promise<HealthResult> {
  const maxZip = options.maxZipBytes ?? MAX_ZIP_BYTES;
  const maxXml = options.maxXmlBytes ?? MAX_XML_BYTES;
  const collector = new HealthCollector(options.wanted ?? new Set(ALL_KINDS));
  const scanner = new XmlScanner(collector.tag);
  let lastReport = -1;
  const progress = (fraction: number) => {
    const rounded = Math.floor(fraction * 100);
    if (rounded !== lastReport) { lastReport = rounded; options.onProgress?.(Math.min(1, fraction)); }
  };

  let stream: ReadableStream<Uint8Array>;
  if (kind === 'zip') {
    if (blob.size > maxZip) throw new ZipError('too_large', `The ZIP is ${Math.round(blob.size / 1e6)} MB; the analyzer reads exports up to ${Math.round(maxZip / 1e6)} MB.`);
    const entry = findExport(await readDirectory(blob));
    checkEntry(entry, maxXml);
    stream = await openEntry(blob, entry, maxXml, (read) => progress(entry.compressedSize ? read / entry.compressedSize : 0));
  } else {
    if (blob.size > maxXml) throw new ZipError('too_large', `The file is ${Math.round(blob.size / 1e6)} MB; the analyzer reads up to ${Math.round(maxXml / 1e6)} MB of XML.`);
    let read = 0;
    stream = blob.stream().pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) { read += chunk.byteLength; progress(blob.size ? read / blob.size : 0); controller.enqueue(chunk); },
    }));
  }

  const decoder = new TextDecoder('utf-8');
  const reader = stream.getReader();
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    scanner.push(decoder.decode(value, { stream: true }));
  }
  scanner.push(decoder.decode());
  scanner.end();
  progress(1);
  return collector.result(bytes);
}
