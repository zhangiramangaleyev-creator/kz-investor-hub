// The list of pages for search engines. New companies appear in it by themselves.
import type { APIContext } from 'astro';
import { companies, site } from '../lib/companies';
import { LANGS } from '../lib/lang';

const pages = ['', 'companies.html', 'compare.html', 'about.html', 'contacts.html', ...companies.map((c) => `company/${c.ticker.toLowerCase()}.html`)];

export const GET = (context: APIContext) => {
  const urls = LANGS.flatMap(([l]) => pages.map((p) => `<url><loc>${new URL(site(l).link(p), context.site)}</loc></url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
