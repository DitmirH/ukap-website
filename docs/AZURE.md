# Hosting on Azure Static Web Apps

UKAP is a registered charity with a **Microsoft for Nonprofits Azure grant** ($2,000 of Azure credit a
year). This guide moves the website from Vercel to **Azure Static Web Apps** so hosting is paid from
that grant. Vercel keeps working until you switch the domain, so you can run both side by side.

## What runs where

| Piece | On Vercel (today) | On Azure |
|---|---|---|
| Website (React/Vite) | Vercel build | Static Web App, built by GitHub Actions (`.github/workflows/azure-static-web-apps.yml`) |
| Page routing (SPA) | `vercel.json` rewrites | `public/staticwebapp.config.json` → `navigationFallback` |
| Contact form `/api/contact` | `api/contact.js` | `azure-api/src/functions/contact.js` — wraps the **same** `api/contact.js` |
| Editor guide | `/editor-guide`, password via `middleware.js` | `/editor-guide` redirects to `/api/editor-guide`, password via `azure-api/src/functions/editorGuide.js` |
| Password page + cookie logic | `shared/editorGuide.js` | same file (copied in by `azure-api/scripts/prepare.mjs`) |
| Sanity Studio | Sanity-hosted (`npx sanity deploy`) | unchanged |

`azure-api/src/shared/` is generated at deploy time (git-ignored). Edit the originals: `api/contact.js`,
`shared/editorGuide.js`, `studio/EDITOR-MANUAL.html`.

## Cost

- **Free plan**: £0. 100 GB bandwidth/month, 2 custom domains, PR preview sites, no SLA. Enough for this site.
- **Standard plan**: a small monthly fee per app (check the Azure pricing calculator) — adds an uptime
  SLA, 5 custom domains and more preview slots. Comfortably covered by the grant.
- The grant is **$2,000 per year, renewed yearly** in the Nonprofit Hub. Unused credit doesn't roll
  over, and if the grant lapses, usage is billed pay-as-you-go to the card on the billing profile.
  Set a calendar reminder to renew, and set an Azure **budget alert** (Cost Management → Budgets).

## One-off setup (about 30 minutes)

### 1. Create the Static Web Apps (Production + Development)
We run **two** Static Web Apps from the same repo so you can preview both Sanity datasets side by
side — even before moving `ukapfoundation.org`:

| Site | Suggested name | Plan | Sanity dataset | Triggers |
|---|---|---|---|---|
| **Production** | `ukap-foundation-web` | Standard (or Free) | `production` | **manual only** (Actions → Run workflow) |
| **Development** | `ukap-foundation-web-dev` | **Free** (£0) | `development` | automatic on push to `main` / `develop` + PR previews |

For each app:
1. Sign in to <https://portal.azure.com> with the account that holds the **nonprofit grant subscription**.
2. **Create a resource → Static Web App**.
3. Subscription: the grant (sponsorship) subscription. Resource group: e.g. `rg-ukap-web-prod` (and `rg-ukap-web-dev` or the same group).
4. Region for the API: **West Europe**.
5. Deployment source: **Other** (we already have `.github/workflows/azure-static-web-apps.yml` in the
   repo — choosing GitHub here makes Azure commit an extra workflow that lacks `prepare.mjs` and
   `AZURE_SWA=true`). If you already chose GitHub when creating an app, delete the auto-generated
   `.github/workflows/azure-static-web-apps-<random-name>.yml` file on GitHub and use our workflow.
6. **Review + create**.

### 2. Connect GitHub
1. In each Static Web App: **Overview → Manage deployment token** → copy the token.
2. In your GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**, add:
   - `AZURE_STATIC_WEB_APPS_API_TOKEN_PROD` → token from the **production** Static Web App
   - `AZURE_STATIC_WEB_APPS_API_TOKEN_DEV` → token from the **development** Static Web App
   (If only one secret is set so far, the other job skips cleanly until you add it.)
3. Push to `main` to deploy **Development** automatically. When you're ready to release **Production**, open the GitHub **Actions** tab → **Azure Static Web Apps** → **Run workflow** (defaults to `prod`). First deploy takes ~3–5 minutes.
4. Each site is live at the Azure URL shown on its Overview page (`https://<random-name>.azurestaticapps.net`).

### 3. Add the settings (secrets for the contact form and editor guide)
In **each** Static Web App → **Settings → Environment variables** (production) → add:

| Name | Value |
|---|---|
| `SMTP_USER` | the Microsoft 365 mailbox that sends form emails (same as Vercel) |
| `SMTP_PASS` | its password / app password (same as Vercel) |
| `CONTACT_EMAIL` | fallback inbox used only when a form has no recipients set in Sanity (on dev you can point this at a test inbox) |
| `EDITOR_GUIDE_PASSWORD` | the editor guide password |

Save — no redeploy needed for these.

### How the Sanity dataset is chosen
The Sanity project (`ijgeixey`) already has two datasets — `development` and `production` — matching
the two workspaces in Sanity Studio (`studio/sanity.config.js`).

`VITE_SANITY_DATASET` is a **build-time** Vite variable, so it lives in
`.github/workflows/azure-static-web-apps.yml` (not in Azure's runtime Environment variables):
- The **Production** job builds with `VITE_SANITY_DATASET: production`.
- The **Development** job builds with `VITE_SANITY_DATASET: development`.
- As a safety net, `src/lib/sanityClient.js` always forces `production` on `ukapfoundation.org` and
  `www.ukapfoundation.org`.

### 4. Allow the Azure address in Sanity
<https://www.sanity.io/manage> → project **ijgeixey** → **API → CORS origins** → add:
- `https://*.azurestaticapps.net` (covers the main Azure URL and PR previews). Allow credentials: off.

### 5. Test on the Azure URL
- Home, Events, News, Resources load with content (development dataset, like the Vercel staging site).
- Refresh on a deep link, e.g. `/resources/cv-writing-tips` — it should load, not 404.
- Submit the contact form → email arrives.
- `/editor-guide` → password page → guide.

## Moving the domain (when you're ready)
1. Static Web App → **Custom domains → Add**:
   - `www.ukapfoundation.org` → Azure shows a **CNAME** to add at your DNS provider.
   - `ukapfoundation.org` (apex) → Azure shows a **TXT** record to prove ownership, then an
     **ALIAS/ANAME** (or A record) pointing at the app — depends on your DNS provider.
2. Add the records, wait for validation (minutes to an hour). Azure issues SSL automatically.
3. Sanity CORS: `https://ukapfoundation.org` and `https://www.ukapfoundation.org` should already be there.
4. Check the live site uses **production** content (the domain is in `PRODUCTION_HOSTS` in `src/lib/sanityClient.js`).
5. Remove the domain from Vercel.

## After switching (clean-up, optional)
Once Azure has run happily for a few weeks you can remove the Vercel-only pieces:
`vercel.json`, `middleware.js`, the `@vercel/functions` dependency, and the Vercel project.
Keep `api/contact.js` and `shared/editorGuide.js` — Azure uses them.

## Local testing (optional)
```bash
npm i -g @azure/static-web-apps-cli azure-functions-core-tools@4
cd azure-api && npm install && cp local.settings.example.json local.settings.json   # fill in values
cd .. && AZURE_SWA=true npm run build
swa start dist --api-location azure-api
```
