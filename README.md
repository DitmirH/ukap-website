# UKAP Foundation Website

Public website for the **UKAP Foundation** (UK Albanian Professionals Foundation, UK registered charity No. 1215303). Built with React + Vite, backed by **Sanity CMS**, and deployed to **Azure Static Web Apps** (two environments: Production and Development).

For deeper guides in this repo:
- **[`docs/AZURE.md`](docs/AZURE.md)** — Azure Static Web Apps setup, secrets, custom domain & local testing
- **[`docs/BRAND.md`](docs/BRAND.md)** — Brand rules, colour tokens and typography
- **[`WEBSITE-OVERVIEW.md`](WEBSITE-OVERVIEW.md)** — Full technical tour of pages, components and Sanity schemas
- **[`CLAUDE.md`](CLAUDE.md)** — Developer & AI-agent working conventions

---

## Architecture

| Piece | What it does | Hosted on |
|---|---|---|
| **Website** (`src/`) | React 18 + Vite SPA; fetches live content from Sanity at runtime (no rebuild needed for content edits) | Azure Static Web Apps (Prod + Dev) |
| **API** (`azure-api/` wrapping `api/contact.js` & `shared/editorGuide.js`) | `/api/contact` (Microsoft 365 SMTP) and password-protected `/editor-guide` | Azure Functions (bundled with Static Web Apps) |
| **Sanity Studio** (`studio/`) | Content editor with two workspaces: `/dev` (`development`) and `/prod` (`production`) | Sanity hosting (`npx sanity deploy`) |
| **Local email server** (`server/`) | Express wrapper around the contact form for local development only | Local (`http://localhost:3333` / `3001`) |

---

## Project layout

```
├── src/                      # React frontend (components/, pages/, lib/, styles/, main.jsx)
├── public/                   # Static assets (brand/, images/, fonts/) + staticwebapp.config.json
├── api/contact.js            # Contact-form email handler (shared by Azure Functions and Vercel)
├── azure-api/                # Azure Functions wrapper (contact + editorGuide)
├── shared/editorGuide.js     # Password-gate logic for /editor-guide
├── server/                   # Local-only Express email server (port 3001)
├── studio/                   # Sanity Studio app (separate npm package) + EDITOR-MANUAL.html
├── .github/workflows/        # Azure Static Web Apps CI/CD (Prod + Dev + PR previews)
└── docs/                     # AZURE.md, BRAND.md, brand-guide/, concepts/
```

Routes live in `src/main.jsx`: `/`, `/about`, `/events`, `/events/:slug`, `/resources`, `/resources/:slug`, `/blog`, `/blog/:slug`, `/team`, `/sponsors`, `/donate`, `/page/:slug`, `/privacy-policy`, `/terms-and-conditions` (plus the hidden, password-protected `/editor-guide`).

---

## Getting started locally

### Prerequisites

- **Node.js 20+**
- npm

### Install dependencies

```bash
npm install
cd studio && npm install
cd ../server && npm install   # only needed if testing the contact form locally
```

### Run locally

```bash
npm run dev              # site only → http://localhost:5173
npm run dev:frontend     # site (5173) + Sanity Studio (http://localhost:3333)
npm run dev:all          # site + Sanity Studio + local email server (http://localhost:3001)
```

> **Important:** Run the frontend on **port 5173** — Sanity's CORS allowlist only permits `http://localhost:5173`, so other ports load without CMS content.

You do **not** need a `.env` file just to run the frontend locally: `src/lib/sanityClient.js` defaults to project `ijgeixey` and the `development` dataset. If you want to test the contact form locally, copy `.env.example` to `.env.development` and fill in your Microsoft 365 SMTP credentials.

---

## Sanity CMS & datasets

Project ID: `ijgeixey` (two datasets: `development` and `production`).

- **Sanity Studio** exposes both workspaces from a single deployment:
  - `/dev` → `development` dataset
  - `/prod` → `production` dataset
- **Deploy Studio changes** (hosted by Sanity, not Azure/Vercel):
  ```bash
  cd studio
  npx sanity login
  npx sanity deploy
  ```
- **How the site chooses a dataset** (`src/lib/sanityClient.js`):
  1. `ukapfoundation.org` and `www.ukapfoundation.org` always use `production`.
  2. Everywhere else (`.azurestaticapps.net`, PR previews, localhost) uses the build-time `VITE_SANITY_DATASET` variable, defaulting to `development`.
- **CORS origins** ([sanity.io/manage](https://www.sanity.io/manage) → project `ijgeixey` → **API → CORS origins**) must include:
  - `http://localhost:5173`
  - `https://*.azurestaticapps.net`
  - `https://ukapfoundation.org` and `https://www.ukapfoundation.org`

---

## Deployment (Azure Static Web Apps)

`.github/workflows/azure-static-web-apps.yml` deploys two Static Web Apps from this repository:

| Environment | Static Web App | Sanity dataset (`VITE_SANITY_DATASET`) | Triggers |
|---|---|---|---|
| **Development** | `ukap-foundation-web-dev` | `development` | automatic on push to `main` / `develop` + PR previews |
| **Production** | `ukap-foundation-web` | `production` | **manual only** (Actions → Azure Static Web Apps → Run workflow) |

### GitHub repository secrets (`Settings → Secrets and variables → Actions`)

| Secret | Value |
|---|---|
| `AZURE_STATIC_WEB_APPS_API_TOKEN_PROD` | Deployment token from `ukap-foundation-web` |
| `AZURE_STATIC_WEB_APPS_API_TOKEN_DEV` | Deployment token from `ukap-foundation-web-dev` |

### Azure runtime settings (on each Static Web App → `Settings → Environment variables`)

| Variable | Purpose |
|---|---|
| `SMTP_USER` | Dedicated Microsoft 365 sender mailbox (e.g. `website@ukapfoundation.org`, Authenticated SMTP enabled) |
| `SMTP_PASS` | Password or app password for `SMTP_USER` |
| `CONTACT_EMAIL` | Fallback distribution list used **only** when a form has no recipients configured in Sanity |
| `EDITOR_GUIDE_PASSWORD` | Password for `/editor-guide` (returns 404 if unset) |

> **Per-form recipients:** Each form in Sanity has its own **Recipients (Distribution List)** field. When set, submissions go only to those addresses (with `Reply-To` set to the visitor's email so team replies go directly from the team member's own inbox). `CONTACT_EMAIL` is only used as a fallback when a form has no recipients configured.

See **[`docs/AZURE.md`](docs/AZURE.md)** for the full step-by-step setup, custom domain cutover, and local Azure Functions testing. *(Vercel config — `vercel.json` and `middleware.js` — remains in the repo until the domain cutover is complete.)*

---

## Build

```bash
npm run build            # production build → dist/
AZURE_SWA=true npm run build   # Azure build (omits static /editor-guide copy)
```

---

## License

© UKAP Foundation (UK Registered Charity No. 1215303)
