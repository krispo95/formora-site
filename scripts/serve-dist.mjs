// Serves dist/ the way GitHub Pages serves the repository: under
// /formora-site/, a folder answers with its index.html, and an unknown path
// gets 404.html with status 404. No dependencies, nothing but GET and HEAD.
//
//   node scripts/serve-dist.mjs [port] [host]
//
// The host defaults to loopback; pass the Mac's LAN address to open the
// build on a phone on the same Wi-Fi.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const port = Number(process.argv[2] ?? 4330);
const host = process.argv[3] ?? '127.0.0.1';
const root = new URL('../dist/', import.meta.url).pathname;
const base = '/formora-site';
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
};

async function file(path) {
  try {
    const s = await stat(path);
    if (s.isDirectory()) return file(join(path, 'index.html'));
    return { body: await readFile(path), type: types[extname(path)] ?? 'application/octet-stream' };
  } catch { return null; }
}

createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname === base) { res.writeHead(301, { Location: `${base}/` }).end(); return; }
  if (!url.pathname.startsWith(`${base}/`)) { res.writeHead(404).end(); return; }
  const rel = normalize(decodeURIComponent(url.pathname.slice(base.length))).replace(/^(\.\.[/\\])+/, '');
  const hit = await file(join(root, rel));
  if (hit) { res.writeHead(200, { 'Content-Type': hit.type }).end(req.method === 'HEAD' ? undefined : hit.body); return; }
  const missing = await file(join(root, '404.html'));
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(missing?.body ?? 'Not found');
}).listen(port, host, () => console.log(`dist on http://${host}:${port}${base}/`));
