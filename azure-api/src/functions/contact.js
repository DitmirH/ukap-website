/**
 * POST /api/contact — sends contact-form emails via Microsoft 365 SMTP.
 * Wraps the exact same handler Vercel uses (api/contact.js, copied to src/shared/ by scripts/prepare.mjs)
 * so there's one copy of the email logic.
 * App settings needed: SMTP_USER, SMTP_PASS, CONTACT_EMAIL.
 */
import { app } from '@azure/functions'
import handler from '../shared/contact-handler.js'

app.http('contact', {
  route: 'contact',
  methods: ['POST', 'GET'],
  authLevel: 'anonymous',
  handler: async (request, context) => {
    let body = {}
    if (request.method === 'POST') {
      try {
        body = await request.json()
      } catch {
        return { status: 400, jsonBody: { message: 'Invalid JSON body' } }
      }
    }

    // Minimal Vercel/Express-style req/res adapter
    let status = 200
    let payload = null
    const res = {
      status(code) { status = code; return res },
      json(obj) { payload = obj; return res },
    }
    try {
      await handler({ method: request.method, body }, res)
    } catch (err) {
      context.error('Contact handler error', err)
      return { status: 500, jsonBody: { success: false, message: 'Failed to submit form' } }
    }
    return { status, jsonBody: payload }
  },
})
