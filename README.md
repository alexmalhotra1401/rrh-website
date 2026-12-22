# RRH Construction Consulting website

Static marketing site built with **Vite + TypeScript + Tailwind CSS v4**, with no UI framework.
It deploys to **Vercel**: static pages from the Vite build, plus one serverless function for the contact form.

> Status: **All five main pages built**: Home, About, Services, Projects and Contact, plus a 404 page and four
> legal pages, which are **drafts awaiting business and legal review** (see "Legal pages" in section 7).
> The contact form and its Vercel Function are implemented and need email settings before they
> can send (section 8). See `docs/brand-and-design.md` for the brand assessment, design system and the
> list of content awaiting confirmation.

| URL | File |
|---|---|
| `/` | `index.html` |
| `/about/` | `about/index.html` |
| `/services/` | `services/index.html` (anchors: `#residential-construction`, `#construction-consulting`, `#architectural-design`, `#permits`, `#digital-solutions`) |
| `/projects/` | `projects/index.html` |
| `/contact/` | `contact/index.html` (accepts `?service=permits&stage=plans` to pre-select choices) |
| `/privacy-policy/` `/terms-and-conditions/` `/cookie-policy/` `/accessibility/` | `<name>/index.html` (drafts) |
| `/digital` | 301 redirect to https://rrhdigitalsolutions.com/ (`redirects` in `vercel.json`, no page) |
| `/api/contact` | `api/contact.ts` (Vercel Function) |

## Project structure

```
rrh-construction/
├── index.html               Homepage
├── about/ services/ projects/ contact/   index.html for each page
├── privacy-policy/ terms-and-conditions/ cookie-policy/ accessibility/   Legal pages
├── 404.html                 Not-found page (Vercel serves it automatically with a 404 status)
├── api/contact.ts           Contact form handler (Vercel Function, emails via Resend)
├── vercel.json              Build settings, caching and security headers
├── src/
│   ├── main.ts              Entry: imports styles + initialises scripts
│   ├── styles/main.css      Design tokens (@theme), base styles, components
│   ├── scripts/             header, mobile-menu, reveal, project-filter, contact-form (lazy-loaded)
│   ├── data/images.json     Photo list: sizes, crops, alt text
│   └── partials/            header, footer, logo, cta-band, approach-steps, start-where, schema-business, …
├── public/                  Copied to dist/ as-is
│   ├── images/              Optimised AVIF / WebP / JPEG (generated, see below)
│   ├── fonts/               Self-hosted Newsreader + Manrope (OFL licences included)
│   ├── favicon.svg
├── assets-src/photos/       Original photos (source for npm run images)
├── scripts/optimize-images.mjs
├── docs/brand-and-design.md
├── vite.config.ts           Pages list, partial includes, sitemap/robots generation
└── tsconfig.json
```

### How partials and pictures work
- `<!-- @include header.html -->` inserts `src/partials/header.html` at dev and build time.
- `<!-- @picture name="framing" sizes="(min-width: 1024px) 50vw, 100vw" -->` writes a full responsive `<picture>`
  (AVIF, WebP and JPEG srcsets, width/height, lazy loading, alt text) from `src/data/images.json`. Add `eager` for
  the page's main image, `alt="..."` to override the alt text, and `class="..."` to style the `<img>`.
- Nav links with `data-nav` get `aria-current="page"` automatically on their own page.
- `%YEAR%` becomes the current year, and `%SITE_URL%` becomes your domain (see below). The footer year also updates
  in the browser, so it stays right if the year turns before the next deploy.
- `%EMAIL%` becomes `contactEmail` from `vite.config.ts`. `%EMAIL_TEXT%` is the same address for visible text.
- `<!-- @draft --> … <!-- @enddraft -->` is kept until `legalApproved` is `true` in `vite.config.ts`.

## 1. Install
Requires Node.js 20.19+ (22 LTS recommended).
```bash
npm install
```

## 2. Run locally
```bash
npm run dev          # http://localhost:5173
```

## 3. Build for production
```bash
SITE_URL=https://www.your-domain.com npm run build
```
Output goes to `dist/`. The build type-checks TypeScript first and fails on errors.

`SITE_URL` (no trailing slash) turns on canonical tags, `og:url` / `og:image` and `sitemap.xml`. Without it, those
are left out rather than published with a wrong domain, and the build prints a warning. You can also put it in a
`.env` file: `SITE_URL=https://www.your-domain.com`.

## 4. Preview the production build
```bash
npm run preview      # serves dist/ at http://localhost:4173
```
Note: `vite preview` falls back to the homepage for unknown URLs and has no `/api`. Vercel serves `404.html` with
a real 404 status. `/digital` also only redirects on Vercel or with `vercel dev`. To run the site **and** the contact function locally, use the Vercel CLI:
```bash
npx vercel link      # once, connects the folder to your Vercel project
npx vercel env pull  # optional: copies the project's env vars into .env.local
npx vercel dev       # http://localhost:3000, with /api/contact working
```

## 5. Deploy to Vercel

**Option A: Git integration (recommended)**
1. Push this folder to a GitHub, GitLab or Bitbucket repository.
2. Vercel dashboard → **Add New… → Project** → import the repository.
3. Vercel reads `vercel.json`, so the settings fill in automatically:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
4. Under **Environment Variables**, add `SITE_URL` = `https://www.your-domain.com`, plus the contact form variables
   from section 8.
5. Under **Settings → Build and Deployment → Node.js Version**, pick 22.x.
6. Deploy. Every push to the production branch redeploys; other branches and pull requests get preview URLs.

**Option B: Vercel CLI**
```bash
npx vercel           # first run links the project and creates a preview deployment
npx vercel --prod    # production deployment
```

**Routing on Vercel.** Each page is a real file (`about/index.html` and so on), so `/about/` (and `/about`) work
on refresh and direct visits with no rewrites. Unknown URLs get `404.html` with a 404 status automatically. There
is deliberately no catch-all rewrite to `index.html`, which would hide real 404s. Files in `api/` become serverless
functions. `vercel.json` sets long-lived caching for hashed assets and fonts, `no-store` for `/api`, and basic
security headers.

This was checked with `vercel build`, Vercel's own local build. It produced the static pages, `404.html`, the
`api/contact` function and the header rules without errors.

## 6. Connect a custom domain
Project → **Settings → Domains** → **Add** → enter `www.your-domain.com`, and add the apex domain too. Vercel
offers to redirect one to the other; pick the one that matches `SITE_URL`. Add the DNS records Vercel shows
(usually an `A` record for the apex and a `CNAME` for `www`) at your DNS provider. HTTPS certificates are issued
automatically. Then set `SITE_URL` to the same address and redeploy.

## 7. Update content and images

**Text** lives directly in the HTML: `index.html` for page content, and `src/partials/` for header, footer and logo.
Phone and address appear in several pages and partials, including the JSON-LD in `src/partials/schema-business.html`. Search for
`637-4634` or `17800` to find every instance.

**Email**: change `contactEmail` at the top of `vite.config.ts`. Every page and the structured data follow. The inbox
that receives form inquiries is separate: `CONTACT_TO_EMAIL` in Vercel (section 8).

**Legal pages**: these are drafts. Until they are approved they show a "Draft for review" notice, carry `noindex` and
stay out of `sitemap.xml`. To publish them:
1. Have RRH and an attorney review the text.
2. Replace every highlighted `<mark data-confirm>` marker with the confirmed detail.
3. Set `legalApproved = true` in `vite.config.ts` and deploy. The build fails if a marker is left.

Update the Privacy and Cookie Policies **before** turning on Turnstile, an analytics tool (the `@vercel/analytics`
package is installed but not used) or any other third-party service. They currently say none is in use.

**Images**
1. Put the original in `assets-src/photos/`.
2. Add an entry to `src/data/images.json` (file, widths, output width/height, optional crop, alt text).
3. Run `npm run images`, which writes `public/images/<name>-<width>.{avif,webp,jpg}`.
4. Place it with `<!-- @picture name="yourname" sizes="..." -->`.

**Projects**: copy one `<li class="project-card">` in `projects/index.html`. Its `data-category` must match one of
the filter buttons (`site`, `framing`, `utilities`, `interiors`, `completed`); add a button to create a new category.

**Services**: copy one `<article>` block in `services/index.html`, give it a new `id`, and add it to the index list
at the top of the page.

**Logo**: replace the contents of `src/partials/logo.html` (inline SVG recommended) and `public/favicon.svg`.

**Adding a page**: create `new-page/index.html` (copy `about/index.html`), add it to `pages` and `sitemapPaths` in
`vite.config.ts`, and link it from `src/partials/header.html` and `footer.html`.

## 8. Contact form

**How it works.** `/contact/` validates in the browser, then POSTs JSON to `/api/contact`, handled by
`api/contact.ts` (a Vercel Function on the Node.js runtime). The function validates again, drops honeypot spam,
optionally verifies Cloudflare Turnstile (Turnstile works on any host), and emails the inquiry through
**Resend**, with Reply-To set to the visitor. There are no extra npm packages; it calls Resend's HTTP API directly.

**Honest by design.** The visitor sees "Thank you, your inquiry has been sent" **only** when Resend confirms the
email was accepted. Until the variables below are set, the function answers `503 not_configured` and the page says
the message was *not* sent and shows the phone number.

**Setup**
1. Create a Resend account, add and verify your domain (Resend shows the DNS records to add), and create an API key
   with "sending access".
2. In Vercel → Project → **Settings → Environment Variables**, add the variables below for Production (and Preview
   if you want to test on preview URLs). Mark the keys as **Sensitive**.
3. Optional but recommended: create a **Turnstile** widget in the Cloudflare dashboard (free, no need to host
   there) for your domain, plus the `*.vercel.app` preview domain if wanted. Add the site key as
   `VITE_TURNSTILE_SITE_KEY` and the secret as `TURNSTILE_SECRET_KEY`. Set both or neither.
4. Redeploy (environment changes only apply to new deployments), submit a test inquiry, and confirm it arrives.

| Name | Sensitive | Purpose |
|---|---|---|
| `RESEND_API_KEY` | Yes | Resend API key (required to send) |
| `CONTACT_TO_EMAIL` | No | Inbox that receives inquiries (required) |
| `CONTACT_FROM_EMAIL` | No | Sender address on your Resend-verified domain, e.g. `website@your-domain.com` (required) |
| `TURNSTILE_SECRET_KEY` | Yes | Turnstile server-side verification (optional) |
| `VITE_TURNSTILE_SITE_KEY` | No (public) | Turnstile widget on the page; read at build time (optional) |
| `SITE_URL` | No | Canonical/OG URLs and sitemap; read at build time |

Only variables starting with `VITE_` reach the browser, and the site key is meant to be public. The API key and
the Turnstile secret are only read inside the function.

**Responses from `/api/contact`:** `200 {ok:true}` = sent · `400 invalid_fields` (with per-field messages) ·
`400 verification_failed` · `503 not_configured` · `502 send_failed` (details in the Vercel function logs) ·
`405` for other methods.

## 9. Maintain and redeploy
- Content edit → commit → push; Vercel rebuilds automatically (about a minute). Roll back from the Deployments tab if needed.
- Check locally first with `npm run build && npm run preview`.
- Keep dependencies current with `npm outdated` / `npm update`. There are only five dev dependencies and no
  runtime dependencies.
- Fonts in `public/fonts/` are cached as immutable. If you replace a font file, give it a new filename.

## Quality checks run on this build
- Lighthouse (mobile, local preview): Home 98/100/100/100, Services 98/100/100/100, Contact 99/100/100/100
  (Performance / Accessibility / Best Practices / SEO). CLS ≤ 0.002.
- All 5 pages checked at 320, 390, 820 and 1440px: no horizontal overflow, no broken images, one h1 each, no console errors.
- Every internal link and anchor resolves.
- Contact form: required-field errors with focus moved to the first one, `?service=`/`?stage=` prefill,
  correct messages for 404/503 (not sent) and 200 (sent). The Vercel function was unit-tested for
  "not configured", validation, honeypot, Turnstile pass/fail, the Resend request, a Resend failure and the 405
  for other methods.
- `vercel build` completed without errors.
- Projects filter: aria-pressed state and live-region result count.
- Mobile menu: aria-expanded, focus trap, Escape to close, focus returned to the toggle, scroll lock.
- Content stays visible with JavaScript disabled and under reduced motion.
