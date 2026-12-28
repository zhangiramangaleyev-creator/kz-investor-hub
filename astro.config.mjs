import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://zhangiramangaleyev-creator.github.io',
  base: '/kz-investor-hub',
  // Produces companies.html, contacts.html, ... so the old addresses keep working.
  build: { format: 'preserve' },
  redirects: { '/kaspi': '/kz-investor-hub/company/kspi.html' },
});
