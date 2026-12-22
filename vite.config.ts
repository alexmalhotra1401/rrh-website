import { defineConfig, loadEnv, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import site from './src/data/site.json' with { type: 'json' };

const root = import.meta.dirname;

/**
 * Legal pages are drafts until RRH and its attorney approve them. While this is false they show a draft notice,
 * carry noindex and stay out of sitemap.xml, and proposed terms are highlighted. Set it to true to publish: the
 * notices and highlights go, and the build fails if a data-confirm marker is left outside a draft block.
 */
const legalApproved = false;

/**
 * Pages of the site. Each folder/index.html is served at a clean URL (/about/).
 * To add a page: create the HTML file, add it here and (if public) to sitemapPaths.
 */
const pages: Record<string, string> = {
  main: 'index.html',
  about: 'about/index.html',
  services: 'services/index.html',
  projects: 'projects/index.html',
  contact: 'contact/index.html',
  privacy: 'privacy-policy/index.html',
  terms: 'terms-and-conditions/index.html',
  cookies: 'cookie-policy/index.html',
  accessibility: 'accessibility/index.html',
  notFound: '404.html',
};

/** Public URLs listed in sitemap.xml (404 excluded). */
const legalPaths = ['/privacy-policy/', '/terms-and-conditions/', '/cookie-policy/', '/accessibility/'];
const sitemapPaths = ['/', '/about/', '/services/', '/projects/', '/contact/', ...(legalApproved ? legalPaths : [])];

type Photo = { widths: number[]; width: number; height: number; alt: string };

/**
 * Tiny HTML component system, no framework needed:
 *
 *   <!-- @include header.html -->
 *     → contents of src/partials/header.html (nested includes allowed)
 *
 *   <!-- @picture name="framing" sizes="(min-width: 1024px) 50vw, 100vw" class="..." eager -->
 *     → responsive <picture> (AVIF + WebP + JPEG srcsets) from src/data/images.json.
 *       `alt="..."` overrides the default alt text; `eager` marks the LCP image.
 *
 *   <!-- @draft --> ... <!-- @enddraft -->
 *     → kept while legalApproved is false, removed once it is true.
 *
 * Also: %YEAR% → current year, %SITE_URL% → site address, the business details in src/data/site.json (see tokens
 * below), and nav links whose href matches the current page get aria-current="page".
 */
function htmlComponents(siteUrl: string): Plugin {
  const partialsDir = resolve(root, 'src/partials');
  const imagesFile = resolve(root, 'src/data/images.json');

  const tokens: Record<string, string> = {
    YEAR: String(new Date().getFullYear()),
    SITE_URL: siteUrl,
    SITE_HOST: new URL(siteUrl).host,
    BUSINESS_NAME: site.name,
    EMAIL: site.email,
    EMAIL_TEXT: site.email.replace('@', '@<wbr />'), // visible text: may wrap after the @ on narrow screens
    PHONE: site.phone,
    PHONE_LINK: site.phoneLink,
    STREET: site.street,
    CITY: site.city,
    REGION: site.region,
    ZIP: site.zip,
    COUNTRY: site.country,
    DIGITAL_HOST: new URL(site.digitalUrl).host,
  };

  const attrs = (src: string) => {
    const out: Record<string, string | true> = {};
    for (const m of src.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) out[m[1]] = m[2] ?? true;
    return out;
  };

  const picture = (raw: string, photos: Record<string, Photo>) => {
    const a = attrs(raw);
    const name = String(a.name);
    const p = photos[name];
    if (!p) throw new Error(`@picture: unknown image "${name}"`);
    const sizes = String(a.sizes ?? '100vw');
    const set = (ext: string) => p.widths.map((w) => `/images/${name}-${w}.${ext} ${w}w`).join(', ');
    const fallback = p.widths[Math.min(2, p.widths.length - 1)];
    const alt = (typeof a.alt === 'string' ? a.alt : p.alt).replace(/"/g, '&quot;');
    const loading = a.eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"';
    const cls = typeof a.class === 'string' ? ` class="${a.class}"` : '';
    return `<picture>
  <source type="image/avif" srcset="${set('avif')}" sizes="${sizes}" />
  <source type="image/webp" srcset="${set('webp')}" sizes="${sizes}" />
  <img src="/images/${name}-${fallback}.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="${p.width}" height="${p.height}" alt="${alt}" ${loading}${cls} />
</picture>`;
  };

  const include = (html: string, depth = 0): string =>
    html.replace(/<!--\s*@include\s+([\w./-]+)\s*-->/g, (_, file: string) => {
      if (depth > 5) throw new Error('Partial include depth exceeded');
      return include(readFileSync(resolve(partialsDir, file), 'utf8'), depth + 1);
    });

  return {
    name: 'rrh-html-components',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const photos = JSON.parse(readFileSync(imagesFile, 'utf8')) as Record<string, Photo>;
        const pagePath = ctx.path.replace(/index\.html$/, '');

        let out = include(html)
          .replace(/<!--\s*@picture\s+([\s\S]*?)-->/g, (_, raw: string) => picture(raw, photos))
          .replace(/%([A-Z_]+)%/g, (match, key: string) => tokens[key] ?? match)
          .replace(/[ \t]*<!--\s*@draft\s*-->\n?([\s\S]*?)[ \t]*<!--\s*@enddraft\s*-->\n?/g, legalApproved ? '' : '$1');

        if (legalApproved && out.includes('data-confirm')) {
          throw new Error(`${ctx.path}: resolve every data-confirm marker before setting legalApproved to true`);
        }

        // Mark the current page in navigation (links carrying data-nav).
        out = out.replace(/<a([^>]*?)href="([^"]+)"([^>]*?)data-nav([^>]*)>/g, (m, a, href: string, b, c) =>
          href === pagePath ? `<a${a}href="${href}"${b}data-nav aria-current="page"${c}>` : m,
        );

        return out;
      },
    },
    handleHotUpdate({ file, server }) {
      if (file.startsWith(partialsDir) || file === imagesFile) server.ws.send({ type: 'full-reload' });
    },
  };
}

/** Writes sitemap.xml and robots.txt into dist/ after the build. */
function seoFiles(siteUrl: string): Plugin {
  return {
    name: 'rrh-seo-files',
    apply: 'build',
    closeBundle() {
      const dist = resolve(root, 'dist');
      if (!existsSync(dist)) return;
      const today = new Date().toISOString().slice(0, 10);
      const urls = sitemapPaths
        .map((p) => `  <url><loc>${siteUrl}${p}</loc><lastmod>${today}</lastmod></url>`)
        .join('\n');
      writeFileSync(
        resolve(dist, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      );
      const robots = ['User-agent: *', 'Allow: /', '', `Sitemap: ${siteUrl}/sitemap.xml`];
      writeFileSync(resolve(dist, 'robots.txt'), robots.join('\n') + '\n');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // SITE_URL is an optional override; normally the address comes from src/data/site.json.
  const siteUrl = (env.SITE_URL || site.url).replace(/\/+$/, '');
  return {
    plugins: [tailwindcss(), htmlComponents(siteUrl), seoFiles(siteUrl)],
    build: {
      target: 'es2020',
      assetsInlineLimit: 0,
      rollupOptions: {
        input: Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, resolve(root, v)])),
      },
    },
  };
});
