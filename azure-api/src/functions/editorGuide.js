/**
 * GET/POST /api/editor-guide — the password-protected editor guide on Azure.
 * (/editor-guide redirects here — see public/staticwebapp.config.json.)
 * App setting needed: EDITOR_GUIDE_PASSWORD. Without it the guide returns 404.
 * Login page + cookie logic are shared with the Vercel middleware (shared/editorGuide.js).
 */
import fs from 'node:fs'
import { app } from '@azure/functions'
import { COOKIE, MAX_AGE, tokenFor, readCookie, securityHeaders, loginPage } from '../shared/editorGuide.js'

const GUIDE_URL = '/api/editor-guide'
const guideHtml = fs.readFileSync(new URL('../shared/editor-guide.html', import.meta.url), 'utf8')
const html = (body, status) => ({ status, body, headers: { ...securityHeaders, 'content-type': 'text/html; charset=utf-8' } })

app.http('editorGuide', {
  route: 'editor-guide',
  methods: ['GET', 'POST'],
  authLevel: 'anonymous',
  handler: async (request) => {
    const password = process.env.EDITOR_GUIDE_PASSWORD
    if (!password) return { status: 404, body: 'Not found', headers: securityHeaders }

    const expected = await tokenFor(password)

    if (request.method === 'POST') {
      const form = await request.formData()
      if (String(form.get('password') || '') !== password) return html(loginPage({ error: true, action: GUIDE_URL }), 401)
      return {
        status: 303,
        headers: {
          ...securityHeaders,
          location: GUIDE_URL,
          'set-cookie': `${COOKIE}=${expected}; Path=${GUIDE_URL}; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
        },
      }
    }

    if (readCookie(request.headers.get('cookie'), COOKIE) !== expected) return html(loginPage({ action: GUIDE_URL }), 401)
    return html(guideHtml, 200)
  },
})
