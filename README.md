# RRH Construction Consulting website

Static marketing site built with **Vite + TypeScript + Tailwind CSS v4**, with no UI framework.
It deploys to **Cloudflare Pages** as plain static files.

> Status: **All five pages built**: Home, About, Services, Projects and Contact, plus a 404 page.
> The contact form and its Cloudflare Pages Function are implemented and need email settings before they
> can send (section 8). See `docs/brand-and-design.md` for the brand assessment, design system and the
> list of content awaiting confirmation.

| URL | File |
|---|---|
| `/` | `index.html` |
| `/about/` | `about/index.html` |
| `/services/` | `services/index.html` (anchors: `#residential-construction`, `#construction-consulting`, `#architectural-design`, `#permits`) |
| `/projects/` | `projects/index.html` |
| `/contact/` | `contact/index.html` (accepts `?service=permits&stage=plans` to pre-select choices) |
| `/api/contact` | `functions/api/contact.ts` (Cloudflare Pages Function) |

## Project structure

```
rrh-construction/
├── index.html               Homepage
├── about/ services/ projects/ contact/   index.html for each page
├── 404.html                 Not-found page (Cloudflare serves it automatically)
├── functions/api/contact.ts Contact form handler (Cloudflare Pages Function)
├── wrangler.toml.example    Optional config-as-code for Pages + email binding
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
│   └── _headers             Cloudflare cache + security headers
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
- `%YEAR%` becomes the current year, and `%SITE_URL%` becomes your domain (see below).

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
Note: `vite preview` falls back to the homepage for unknown URLs. Cloudflare Pages serves `404.html` with a real
404 status instead.

## 5. Deploy to Cloudflare Pages

**Option A: Git integration (recommended)**
1. Push this folder to a GitHub or GitLab repository.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → choose the repo.
3. Build settings:
   - Framework preset: **None** (or Vite)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `SITE_URL` = `https://www.your-domain.com`
   - Environment variable: `NODE_VERSION` = `22`
4. Save and deploy. Every push to the main branch redeploys; other branches get preview URLs.

**Option B: Direct upload with Wrangler**
```bash
SITE_URL=https://www.your-domain.com npm run build
npx wrangler pages deploy dist --project-name rrh-construction
```

**Routing on Cloudflare.** Each page is a real file (`index.html`, later `about/index.html` and so on), so
`/about/` works on refresh and direct visits with no rewrite rules. Unknown URLs get `404.html` with a 404 status.
No `_redirects` file is needed. `public/_headers` sets long-lived caching for hashed assets and fonts, and basic
security headers.

## 6. Connect a custom domain
Pages project → **Custom domains** → **Set up a custom domain** → enter `www.your-domain.com` (and the apex).
If the domain's DNS is on Cloudflare, records are added automatically; otherwise add the CNAME Cloudflare shows
you at your registrar. Then set `SITE_URL` to the same address and redeploy.

## 7. Update content and images

**Text** lives directly in the HTML: `index.html` for page content, and `src/partials/` for header, footer and logo.
Phone and address appear in several pages and partials, including the JSON-LD in `src/partials/schema-business.html`. Search for
`637-4634` or `17800` to find every instance.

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
`functions/api/contact.ts`. The function validates again, drops honeypot spam, optionally verifies Cloudflare
Turnstile, and emails the inquiry, with Reply-To set to the visitor.

**Honest by design.** The visitor sees "Thank you, your inquiry has been sent" **only** when the function confirms
the email went out. Until email is configured, the function answers `503 not_configured` and the page says the
message was *not* sent and shows the phone number. (`npm run preview` has no functions, so locally you will see
that message too.)

**Setup**
1. Choose an email route:
   - **Cloudflare Email Service** (recommended, public beta since April 2026): onboard your domain for sending, then
     add a **Send Email** binding named `EMAIL` to the Pages project (Settings → Bindings), or use
     `wrangler.toml.example`.
   - **Resend**: verify your domain at resend.com and add the API key as the secret `RESEND_API_KEY`.
2. Add the variables below in Pages → Settings → Variables and Secrets (Production and Preview).
3. Optional but recommended: create a **Turnstile** widget (Cloudflare dashboard → Turnstile) for your domain.
   Put the site key in `VITE_TURNSTILE_SITE_KEY` (a build variable, so it's public) and the secret in
   `TURNSTILE_SECRET_KEY`. Set both or neither.
4. Redeploy, submit a test inquiry, and confirm it arrives.

| Name | Type | Purpose |
|---|---|---|
| `CONTACT_TO_EMAIL` | Variable | Inbox that receives inquiries (required) |
| `CONTACT_FROM_EMAIL` | Variable | Sender on your onboarded/verified domain (required) |
| `EMAIL` | Send Email binding | Cloudflare Email Service (option 1) |
| `RESEND_API_KEY` | Secret | Resend API key (option 2) |
| `TURNSTILE_SECRET_KEY` | Secret | Turnstile server-side verification |
| `VITE_TURNSTILE_SITE_KEY` | Build variable | Turnstile widget on the page (public) |

Secrets live only in Cloudflare settings. Nothing secret is bundled into the frontend.

**Responses from `/api/contact`:** `200 {ok:true}` = sent · `400 invalid_fields` (with per-field messages) ·
`400 verification_failed` · `503 not_configured` · `502 send_failed` · `405` for non-POST requests.

## 9. Maintain and redeploy
- Content edit → commit → push; Cloudflare rebuilds automatically (about a minute).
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
  correct messages for 404/503 (not sent) and 200 (sent). The function was unit-tested for validation, honeypot,
  Turnstile, HTML escaping, delivery failure and malformed JSON.
- Projects filter: aria-pressed state and live-region result count.
- Mobile menu: aria-expanded, focus trap, Escape to close, focus returned to the toggle, scroll lock.
- Content stays visible with JavaScript disabled and under reduced motion.
