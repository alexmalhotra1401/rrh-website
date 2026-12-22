# RRH Construction Consulting: brand assessment and design system

Phase 1 and 2 notes for the website. Covers what the supplied material says about the business, how the
photography is used, the design system the homepage is built on, and what content is still missing.

## 1. Brand assessment

### Positioning (from the supplied company document)
RRH is a **Gardena-based residential construction and consulting firm** serving **Los Angeles–area homeowners**.
Its distinguishing idea, in its own words: it *"brings planning, design coordination, permitting, and construction
together"* and helps homeowners *"understand the decisions in front of you and keep the project moving from one
phase to the next."*

It meets clients at three entry points: an idea, existing plans, or approved plans ready to build.

### Audience
Homeowners (not developers or commercial clients, based on the copy) who want to:
- build a new home (including ADUs or small multi-unit, if confirmed; the photography shows a three-story multi-unit building)
- add living space
- remodel an existing home

They are making a large, unfamiliar purchase. They need clarity, a sense of control, and confidence that the
permit process will not stall them. The site is calm, plain-spoken and confident rather than loud.

### Services (exactly as supplied)
1. Residential Construction
2. Construction Consulting
3. Architectural Design & Construction Drawings
4. Permit Preparation & Coordination

5. Digital Solutions (added December 2026, for businesses; has its own website, reached through `/digital`)

### Strengths visible in the material
- One firm across planning, design coordination, permits and the build (continuity is the core story)
- A clear, homeowner-friendly four-step process
- A real local office address and phone number
- Real job-site photography showing every stage (foundation forms, framing/sheathing, utilities, finished interior, finished exterior)

### Photography review

| File | What it shows | Quality | Use |
|---|---|---|---|
| framing-sheathing (found inside the .docx) | 3-story building in OSB sheathing, blue sky | 1920×1440, sharp, strongest composition | **Hero**; also the social share image |
| foundation-forms | Lot with timber forms staked out | 1920×1440, good | Projects grid |
| bathroom-finish | Finished bath: vanity, marble-look tile surround | 1440×1920 portrait, good | About section (portrait slot) |
| multi-unit-exterior (MLS) | Finished white stucco 3-story building | Screenshot, about 1170×660 usable. Had black side bars and an MLS watermark, both cropped out | Projects grid, kept at moderate display size because of its resolution |
| site-utility-meters | Gas meter bank behind yellow guard rail | 1920×1440, good; the car at the right edge was cropped out | Projects grid (detail shot) |

The framing photo and the MLS exterior appear to show the same building (matching balcony positions). If that is
confirmed, they can become a foundation → framing → finished case study on the Projects page.

All photos get one shared treatment: a slight desaturation (0.92) so the yellow rail and blue sky sit calmly next to
the warm palette. Square corners and hairline captions are used throughout, with no shadows or rounded cards.

### Visual direction
**Architectural editorial, warm and restrained.** Warm paper backgrounds, charcoal type, an editorial serif for
headlines, and one accent taken from the timber and OSB tones in the photography. The serif keeps the site from
reading as a contractor template, and the restrained palette keeps it from reading as a luxury brand that a
homeowner would not call.

## 2. Design system

All tokens are in `src/styles/main.css` (`@theme` block) and become Tailwind utilities such as `bg-paper`,
`text-bronze` and `text-h2`.

### Color
| Token | Hex | Use | Contrast |
|---|---|---|---|
| `paper` | #F6F3EE | Page background | |
| `stone-50` | #EFEBE4 | Alternate sections | |
| `stone-100` | #E6E0D6 | Image placeholders, light text on dark | |
| `line` | #D8D1C5 | Hairlines on light | |
| `ink` | #1C1B19 | Text, dark sections, primary buttons | 16.5:1 on paper |
| `ink-soft` | #3B3935 | Lead paragraphs | 11:1 |
| `graphite` | #625F59 | Secondary text | 5.6:1 |
| `bronze` | #8A5A33 | Accent on light (eyebrows, numerals, focus ring) | 5.9:1 |
| `bronze-deep` | #6E4626 | Primary button hover fill | |
| `bronze-light` | #C99C6E | Accent on dark | 7.4:1 on ink |
| `night-line` | #3A3834 | Hairlines on dark | |

Accent is used sparingly: eyebrows, numerals, one italic word per headline at most, hover lines.

### Typography
- **Newsreader** (variable serif) for display and headings, weight about 380, tight negative tracking
- **Manrope** (variable sans) for body, UI, buttons and eyebrows
- Both self-hosted as latin-subset WOFF2 (about 140 KB total), preloaded, `font-display: swap`, with size-adjusted
  local fallbacks to limit layout shift

| Token | Size (fluid) | Line height |
|---|---|---|
| `text-display` | 2.6rem → 6rem (also capped by viewport height so hero CTAs stay above the fold) | 0.98 |
| `text-h2` | 2.1rem → 4rem | 1.04 |
| `text-h3` | 1.4rem → 1.9rem | 1.15 |
| `text-lead` | 1.1rem → 1.375rem | 1.55 |
| `text-body` | 1.0625rem | 1.7 |
| `eyebrow` | 0.75rem, uppercase, 0.18em tracking | 1.2 |

### Grid and spacing
- Container: `site-container`, max 1440px, gutter `clamp(1.25rem, 4.2vw, 4rem)`
- 12-column grid from `lg` (1024px); content generally sits in 6/6, 5/6 or 1/4/6 splits
- Section rhythm: `section-y` = `clamp(5rem, 3rem + 8vw, 10.5rem)` vertical padding
- Breakpoints: Tailwind defaults (sm 640, md 768, lg 1024, xl 1280)

### Components
- **Buttons**: `.btn` + `.btn-primary` / `.btn-light` / `.btn-outline` / `.btn-outline-light`. 2px radius, at least 52px
  tall, colour wipe on hover, arrow nudges 4px.
- **Text link**: `.link-line`, an underline that retracts on hover.
- **Kicker / eyebrow**: `.eyebrow.kicker`, a short rule before the uppercase label.
- **Header**: transparent at the top, becomes paper with a blur and a hairline after scrolling. Hides on scroll down
  and returns on scroll up or keyboard focus.
- **Mobile menu**: full-screen paper panel that reveals with a clip-path, large serif links, staggered fade.
  Focus is trapped, Escape closes it, and `inert` is set when closed.
- **Service rows**: editorial rows with index, title and description. A bronze rule draws across the top on hover.
- **Image frame**: `.img-frame` (+ `.img-zoom` for a 3.5% zoom on hover) with a caption underneath on a hairline.

### Motion
- Reveal-on-scroll: 24px rise and fade, about 1s, `cubic-bezier(.22,1,.36,1)`, stagger via `--reveal-delay`
- Images reveal with a short clip-path wipe; the hero image settles from 1.06 scale
- The process timeline rule draws left to right
- Everything is disabled under `prefers-reduced-motion`, and content stays visible without JavaScript

## 3. Content gaps and items to confirm

These are the things to supply or confirm before launch. Each is marked in the code with an HTML comment and/or
`data-placeholder`.

1. **Logo.** None supplied. A typographic "RRH | Construction Consulting" wordmark and SVG favicon are placeholders
   (`src/partials/logo.html`, `public/favicon.svg`).
2. **ZIP code.** The document gives *Gardena, CA 90348*. Gardena ZIP codes are 90247–90249, so 90348 looks like a typo
   (likely 90248). It is shown as supplied in the footer, contact section and structured data. Please confirm.
3. **Email address.** Supplied December 2026: info@rrhconstructionconsulting.com. Set in `src/data/site.json`.
4. **Inquiry form delivery.** The form and function are built; they need a receiving inbox, a sender domain and an
   email service (README section 8: Resend on Vercel). Until then the form tells visitors their message was not sent and to call.
5. **Project details.** Names, locations, scope and RRH's role for the photographed work. Captions currently describe
   only what is visible. Please also confirm these are RRH projects.
6. **MLS photo rights.** The exterior shot is a screenshot of an MLS listing photo. Confirm RRH has permission to use
   it, or replace it with an original photo (ideally at higher resolution).
7. **Contractor licence (CSLB) number, insurance, years in business, team.** Strong trust content for a California
   builder; none supplied, so none shown.
8. **Testimonials or reviews.** None supplied. The "Start where you are" section fills that slot for now.
9. **"Why RRH" headlines.** Drafted from the supplied text. Please review the wording.
10. **Domain.** https://rrhconstructionconsulting.com, set in `src/data/site.json`. See `docs/domain-migration.md`.
11. **Legal pages.** Drafted December 2026; they need business and legal review. Proposed terms are highlighted in the text
    (`data-confirm`). Social links are still not supplied.
12. **Team / leadership.** Not supplied, so the About page has no team section. A founder bio and photo would add
    a lot of trust.
13. **Provisional copy to review:** "Why RRH" headlines (home), "How we think about your project" principles
    (about), "A good fit if" lines (services), the projects intro note, and "What happens next" (contact).
    Everything else is the supplied text, lightly edited.
