// @ts-check
import { defineConfig } from 'astro/config';

// The site is a GitHub Pages project site, so every URL carries the
// repository name. Moving to a custom domain later is these two lines and
// nothing else: links are built from `import.meta.env.BASE_URL` and canonical
// URLs from `site`.
export default defineConfig({
  site: 'https://krispo95.github.io',
  base: '/formora-site',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // External files only: the tool pages carry a CSP without
    // 'unsafe-inline' for scripts, and an inlined stylesheet would need it
    // for styles too.
    inlineStylesheets: 'never',
  },
  // The landing page in public/ predates the build and must keep working
  // byte for byte — nothing processes it.
  compressHTML: true,
});
