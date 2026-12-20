import { deflateRawSync, crc32 } from 'node:zlib';

/** A minimal ZIP writer for fixtures: stored or deflated entries, optional lies in the sizes. */
export function zipBytes(files: { name: string; data: string | Uint8Array; store?: boolean; claimSize?: number; encrypted?: boolean }[]): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const raw = typeof f.data === 'string' ? new TextEncoder().encode(f.data) : f.data;
    const body = f.store ? raw : new Uint8Array(deflateRawSync(raw));
    const name = new TextEncoder().encode(f.name);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, f.encrypted ? 1 : 0, true);
    local.setUint16(8, f.store ? 0 : 8, true);
    local.setUint32(14, crc32(raw), true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, f.claimSize ?? raw.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, body);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, f.encrypted ? 1 : 0, true);
    c.setUint16(10, f.store ? 0 : 8, true);
    c.setUint32(16, crc32(raw), true);
    c.setUint32(20, body.length, true);
    c.setUint32(24, f.claimSize ?? raw.length, true);
    c.setUint16(28, name.length, true);
    c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), name);
    offset += 30 + name.length + body.length;
  }
  const cdSize = central.reduce((a, p) => a + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of all) { out.set(p, at); at += p.length; }
  return out;
}

