import type { APIRoute } from 'astro';
import { liveTools, toolPath } from '../content/tools';
import { GUIDES, guidePath } from '../content/guides';
import { COMPARISONS, CHECKED } from '../content/compare';

/**
 * Canonical URLs only. `lastmod` is given where the page records a real
 * content date (guides); elsewhere it is left out rather than set to the
 * build time, which would claim every page changed on every deploy.
 */
export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const url = (path: string) => new URL(`${base}/${path}`, site).href;
  const entries: { loc: string; lastmod?: string }[] = [
    { loc: url('') },
    { loc: url('tools/') },
    ...liveTools().map((t) => ({ loc: url(toolPath(t)) })),
    { loc: url('guides/') },
    ...GUIDES.map((g) => ({ loc: url(guidePath(g)), lastmod: g.updated })),
    { loc: url('compare/') },
    ...COMPARISONS.map((c) => ({ loc: url(`compare/${c.slug}/`), lastmod: CHECKED })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${e.loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
