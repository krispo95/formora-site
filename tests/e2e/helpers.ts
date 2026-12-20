import { expect, type Page, type Request } from '@playwright/test';

/** Strings planted in inputs and file names; none may ever appear on the wire. */
export const SECRETS = ['SECRET-PHOTO-9f3k', 'SECRETNOTE-7731', 'SECRETCAM', '77.77', '1234.5'];

/**
 * Records every request the page makes. The tools may load their own
 * static files and nothing else: no other origin, no POST, no secret in a
 * URL or a body.
 */
export function watchNetwork(page: Page): { requests: Request[]; problems: () => string[] } {
  const requests: Request[] = [];
  page.on('request', (r) => requests.push(r));
  return {
    requests,
    problems: () => {
      const out: string[] = [];
      for (const r of requests) {
        const url = r.url();
        if (url.startsWith('blob:') || url.startsWith('data:')) continue;
        const origin = new URL(url).origin;
        if (origin !== 'http://127.0.0.1:4330') out.push(`other origin: ${url}`);
        if (r.method() !== 'GET') out.push(`${r.method()} ${url}`);
        const body = r.postData() ?? '';
        for (const s of SECRETS) {
          if (url.includes(s) || body.includes(s)) out.push(`secret ${s} in ${url}`);
        }
      }
      return out;
    },
  };
}

/** Fails the test on any console error, CSP violation included. */
export function watchConsole(page: Page): () => string[] {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  return () => errors;
}

export async function expectNoSecretsInStorage(page: Page): Promise<void> {
  const dump = await page.evaluate(async () => JSON.stringify({
    local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie, url: location.href,
    databases: indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : [],
  }));
  expect(dump).not.toContain('formora-tracker');
  expect(dump).not.toContain('formora-glp1-log');
  for (const s of ['SECRETNOTE-7731', 'SECRET-PHOTO-9f3k', '77.77']) expect(dump).not.toContain(s);
}

/** Width and height from a PNG's IHDR chunk. */
export function pngSize(bytes: Buffer): { width: number; height: number } {
  expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}
