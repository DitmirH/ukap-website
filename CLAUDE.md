# UKAP Foundation website — guide for AI agents and developers

Read this first, then `docs/BRAND.md` (brand rules — with screenshots of the original Betsu Works
brand guide in `docs/brand-guide/`) and `WEBSITE-OVERVIEW.md` (full technical tour).

## What this is

Public website for the **UKAP Foundation** (UK Albanian Professionals Foundation), a UK-registered
charity (No. 1215303) advancing education for young adults through scholarships, mentoring and
skills training. React + Vite front end; almost all content comes from **Sanity CMS**.

## Working rules

- **Do not commit, push or create PRs unless the owner explicitly asks.** Leave changes in the
  working tree and list the files you touched.
- **Follow `docs/BRAND.md`.** Gold + black lead, blue + coral are accents, square blocks, uppercase
  condensed headings, coral highlight blocks. Use CSS tokens from `src/styles/index.css` — never
  hard-code hex values in components.
- **Keep Sanity fallbacks.** Components render hard-coded defaults when Sanity has no document, so
  the site never looks broken on an empty dataset. Don't remove that behaviour.
- **Don't change Sanity schemas** (`studio/schemaTypes/`) unless asked — editors depend on them, and
  schema changes need `npx sanity deploy` from `studio/`.
- **Verify visually.** Run `npm run build`, then check pages at 1440px and 390px wide before saying
  you're done.
- Use UK English in copy.

## Commands

```bash
npm run dev:frontend   # site (http://localhost:5173) + Sanity Studio (http://localhost:3333)
npm run dev:all        # the above + local contact-form email server (http://localhost:3001)
npm run dev            # site only
npm run build          # production build → dist/
cd studio && npx sanity deploy   # publish Studio changes (hosted by Sanity, not Vercel)
```

The site **must run on port 5173** locally: Sanity's CORS list only allows that origin, so any other
port loads with no CMS content.

## Layout of the repo

```
src/main.jsx            routes
src/styles/index.css    design tokens + shared classes (buttons, cards, eyebrow, accent, tri-bar,
                        brand strip, watermark, scroll-reveal)
src/components/<Name>/  one folder per component: Name.jsx, Name.css, index.js (barrel);
                        re-exported from src/components/index.js
src/pages/<Name>/       one folder per route, same convention
src/lib/sanityClient.js Sanity client + urlFor() image builder
src/lib/scrollReveal.js global scroll animations (auto-tags elements by selector)
public/brand/           logo files (see docs/BRAND.md §4)
public/images/          placeholder photography (see public/images/CREDITS.md)
public/fonts/           Selawik (body) + Archivo (display)
api/contact.js          Vercel serverless contact-form endpoint (production)
server/                 Express version of the same endpoint (local dev only)
studio/                 Sanity Studio (separate npm app)
docs/BRAND.md           brand rules for the web
docs/brand-guide/       screenshots of the original Betsu Works brand guide (source of truth)
docs/concepts/          agreed design mockups + specs for features not built yet (read README.md)
```

## Key building blocks

| Component | Purpose |
|---|---|
| `PageHeader` | Every inner page's header. `photo` prop → full-bleed photo + overlapping card; without it → solid colour block. `tone`: `black`, `gold`, `coral`. |
| `HeroCarousel` | Homepage hero. A fixed brand slide always comes first; Sanity `heroSlide` docs follow. (No `BrandStrip` here — owner removed it from the hero.) Each Sanity slide has **Card colour** and **Title & button colour** swatch pickers (title, both buttons and active dot share one colour; description text auto black/white). The fixed brand slide's colours are set in `BRAND_SLIDE` in the component (black / gold). |
| `BrandStrip` | Gold vertical "UKAP FOUNDATION" strip (footer only). |
| `ActionCards` | Three homepage action cards — **content hard-coded** in the component. |
| `MissionStrip` | Black impact band; text from Sanity `missionSection`, **stats hard-coded**. |
| `ProgrammesGrid` | "What we do" cards from Sanity `programme` (falls back to defaults + stock photos). |
| `FeatureBanner` | Wide photo with an overlapping colour card — **not Sanity; content passed as props in `Home.jsx` / `About.jsx`**. Props: `image`, `title`, `text`, `cta`, `to`, `tone`, `align`. |
| `HelpWays` | "You can help, in your way" cards — **content hard-coded**. |
| `SectionHead` | Uppercase section title + optional "View all" link. |
| `WhatsOn` | Homepage "What's on" section. Driven by the Sanity **What's On (Events cards)** document (`eventsSection`): *Automatic* shows the next N upcoming events; *Hand-picked* shows cards that each reference an Event. Shows `EventsEmpty` when there's nothing upcoming. |
| `EventCard` | Poster-style event card (approved design). Whole card + "More info →" → `/events/{slug}`; "Book now" → `ticketLink` (hidden for past, sold-out, cancelled, or no link). Colour from `event.cardColour` / card override, else cycles coral → black → gold. Grid wrapper: `.event-card-grid`. |
| `ResourceCard` | Colour-block card for a Resource (`/resources`). Colour from `resource.cardColour`, else rotates blue → gold → coral → black. Grid: `.resource-grid`. |
| `BlogCard` | News card (same style as event cards). Variants: default card (News page); `feature` = lead story (photo + overlapping black panel); `compact` = list row. Home "Latest updates" shows the latest 5: feature left + 4 compact rows right (`.news-layout`). |
| `EventsList`, `TeamCard`, `SponsorsCarousel`, `ContactForm`, `AnnouncementModal` | Sanity-driven content components. |

Untracked work-in-progress components (`AnnouncementBanner`, `AudiencePathways`,
`FinalActionSelector`, `InteractiveImpact`) are not wired into any page — leave them alone unless asked.

## Sanity

- Project `ijgeixey`, two datasets. Studio has a workspace for each: **Development** (`/dev`) and
  **Production** (`/prod`).
- **Dataset is picked by domain** in `src/lib/sanityClient.js`: `ukapfoundation.org` /
  `www.ukapfoundation.org` → `production`; everything else (the staging site
  https://ukap-website-rose.vercel.app, preview deployments, localhost) → `VITE_SANITY_DATASET`,
  defaulting to `development`. Add new live domains to `PRODUCTION_HOSTS` there.
- Content must be published in the right workspace: staging shows Development content, the live
  site shows Production content.
- Hero slides: title, subtitle, image, buttons, duration, card colour and title & button colour are
  used. The old solid-colour, custom hex, text-alignment and overlay options are ignored.
- Programme `color` field is ignored. Blog/event images ≥ 1000px wide become full-bleed headers;
  smaller ones show beside the title.
- **Colour palette**: 15 swatches (blue / coral / gold / black / white × main / lighter / softest).
  Content stores keys like `gold-main`. Defined twice and **must be kept in sync**:
  `studio/lib/palette.js` (Studio) and `src/lib/palette.js` (site, `swatch()` helper gives bg/text
  colours). Studio fields use `colourField()` (`studio/schemaTypes/colourField.js`), which renders
  the clickable `ColourSwatchInput` grid.
- **Resources**: Sanity `resource` (Pages → Resources), tabs Details / Page content / Downloads & links.
  `/resources` lists them (category filter + search, featured first); `/resources/{slug}` renders rich
  content (text, tips list, callout, image, YouTube/Vimeo video, inline download, link card) with a sticky
  Downloads / Useful links panel. Categories are defined in `studio/schemaTypes/resource.js` **and**
  `src/lib/resources.js` — keep in sync. `PageHeader` takes an optional `colour` (palette key).
- **Events**: `event.cardColour` sets the card colour. `/events` lists upcoming events, then an
  **Archive** of past events (newest first) with a year filter. "Upcoming" = `date >= today`.
  Shared GROQ fields live in `src/lib/eventQueries.js`.
- CORS origins (sanity.io/manage → API) must include every domain the site runs on.

## Deployment (Azure — in progress)

Moving from Vercel to **Azure Static Web Apps** (paid by UKAP's Microsoft nonprofit grant). Full guide:
**`docs/AZURE.md`**. Both hosts work from the same repo until the domain moves:
- `.github/workflows/azure-static-web-apps.yml` builds + deploys two Static Web Apps — Development
  (`VITE_SANITY_DATASET=development`, secret `AZURE_STATIC_WEB_APPS_API_TOKEN_DEV`, automatic on
  push to `main`/`develop` + PR previews) and Production (`VITE_SANITY_DATASET=production`, secret
  `AZURE_STATIC_WEB_APPS_API_TOKEN_PROD`, manual `workflow_dispatch` only). `AZURE_SWA=true` skips
  the static guide copy.
- `public/staticwebapp.config.json` — SPA fallback, `/editor-guide` → `/api/editor-guide`, Node 20.
- `azure-api/` — Azure Functions: `contact` (wraps `api/contact.js`) and `editorGuide` (uses
  `shared/editorGuide.js` + `studio/EDITOR-MANUAL.html`). `scripts/prepare.mjs` copies those into
  `azure-api/src/shared/` (git-ignored) — edit the originals, never the copies.

## Deployment (Vercel)

- Import as a **single Vite project** at the repo root. Do **not** use Vercel's "Services"
  multi-app setup — `server/` is local-only and `studio/` deploys to Sanity.
- Env vars: `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET` (= `development`; only affects
  non-live domains), `SMTP_USER`, `SMTP_PASS`, `CONTACT_EMAIL`, `EDITOR_GUIDE_PASSWORD` (editor guide).
- Staging: https://ukap-website-rose.vercel.app (development dataset). Live: ukapfoundation.org
  (production dataset) once the domain is added to the same Vercel project.
- Sanity CORS origins must include `https://*.vercel.app`, `https://ukapfoundation.org` and
  `https://www.ukapfoundation.org`.
- `vercel.json` rewrites everything to `index.html` (SPA) except `/api/*`.

## Editor guide (hidden, password-protected)

`studio/EDITOR-MANUAL.html` is the branded manual for Sanity editors — update it when you add or
change Studio fields. `vite.config.js` copies it into the build as `/editor-guide/index.html`, and
`middleware.js` (Vercel Routing Middleware, `matcher` limited to `/editor-guide`) asks for the
`EDITOR_GUIDE_PASSWORD` env var before serving it. Without that variable the URL returns 404. The
page is not linked anywhere and is sent with `noindex`. The rest of the site has no password gate.

## Known content to clean up

- Sanity has test content ("UKAP ONE / this is a test" hero slides; a post whose image is a QR code).
- Placeholder stock photos in `public/images/`.
- Logo PNGs are low-res; SVGs from Betsu Works would be better.

## Planned work (designed, not built)

See `docs/concepts/README.md`. The **event page** (`/events/{slug}`) redesign is approved: photo
header with selectable card colour, Speakers (configured inline on the Event document — no
separate speaker document), Agenda,
Getting there, Buy-tickets band. It includes the Sanity schema changes and the 15-colour palette.
Events cards (poster design) and the What's on / archive sections are **built** — see `WhatsOn`,
`EventCard` above. The event detail page is still to do.
