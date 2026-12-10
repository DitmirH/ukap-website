/**
 * Password gate for the hidden editor guide ONLY (Vercel Routing Middleware).
 * The rest of the site is public — the `matcher` below limits this to /editor-guide.
 *
 * - The guide lives at https://<site>/editor-guide (not linked anywhere, noindex).
 *   Its source is studio/EDITOR-MANUAL.html, copied into the build by vite.config.js.
 * - Set EDITOR_GUIDE_PASSWORD in Vercel → Settings → Environment Variables, then redeploy.
 *   If it isn't set, the guide returns 404 (never public by accident).
 * - Changing the password logs everyone out.
 * - The login page and cookie logic live in shared/editorGuide.js (also used by the Azure version).
 * Only runs on Vercel — `npm run dev` is not affected.
 */
import { rewrite } from '@vercel/functions'
import { COOKIE, MAX_AGE, tokenFor, readCookie, securityHeaders, loginPage } from './shared/editorGuide.js'

export const config = {
  runtime: 'nodejs',
  matcher: ['/editor-guide', '/editor-guide/:path*'],
}

const GUIDE_PATH = '/editor-guide'
const GUIDE_FILE = '/editor-guide/index.html'

const htmlResponse = (html, status) =>
  new Response(html, { status, headers: { ...securityHeaders, 'content-type': 'text/html; charset=utf-8' } })

export default async function middleware(request) {
  const password = process.env.EDITOR_GUIDE_PASSWORD
  if (!password) return new Response('Not found', { status: 404, headers: securityHeaders })

  const expected = await tokenFor(password)

  // Password form posts back to /editor-guide
  if (request.method === 'POST') {
    const form = await request.formData()
    if (String(form.get('password') || '') !== password) return htmlResponse(loginPage({ error: true, action: GUIDE_PATH }), 401)
    return new Response(null, {
      status: 303,
      headers: {
        ...securityHeaders,
        location: GUIDE_PATH,
        'set-cookie': `${COOKIE}=${expected}; Path=${GUIDE_PATH}; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
      },
    })
  }

  if (readCookie(request.headers.get('cookie'), COOKIE) !== expected) return htmlResponse(loginPage({ action: GUIDE_PATH }), 401)

  // Signed in: serve the guide (works for /editor-guide, /editor-guide/ and /editor-guide/index.html)
  return rewrite(new URL(GUIDE_FILE, request.url), { headers: securityHeaders })
}
