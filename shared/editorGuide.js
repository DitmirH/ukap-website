/**
 * Editor-guide password gate — shared by Vercel (middleware.js) and Azure (azure-api/src/functions/editorGuide.js).
 * Plain JS with no platform imports, so both hosts can use it.
 */
export const COOKIE = 'ukap_editor_guide'
export const MAX_AGE = 60 * 60 * 24 * 30 // 30 days

export async function sha256(text) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** The cookie value that proves someone entered the current password */
export const tokenFor = (password) => sha256(`ukap-guide:${password}`)

export function readCookie(cookieHeader, name) {
  const match = (cookieHeader || '').split(/;\s*/).find((c) => c.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null
}

export const securityHeaders = {
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
}

/** Branded password page. `action` is the URL the form posts back to. */
export function loginPage({ error = false, action = '/editor-guide' } = {}) {
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>UKAP Editor Guide</title>
<link rel="icon" type="image/png" href="/brand/favicon-64.png" />
<style>
  @font-face { font-family: Selawik; src: url(/fonts/selawk.woff2) format("woff2"); font-weight: 400; }
  @font-face { font-family: Selawik; src: url(/fonts/selawkb.woff2) format("woff2"); font-weight: 700; }
  @font-face { font-family: Archivo; src: url(/fonts/archivo-wdth.woff2) format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { min-height: 100vh; display: grid; place-items: center; padding: 24px; font-family: Selawik, "Segoe UI", system-ui, sans-serif; color: #0b0b0c; background: #0b0b0c; }
  .card { width: 100%; max-width: 440px; background: #fff; }
  .bar { display: grid; grid-template-columns: 1fr 1fr 1fr; height: 8px; }
  .bar span:nth-child(1) { background: #3f7ec2; } .bar span:nth-child(2) { background: #db4a47; } .bar span:nth-child(3) { background: #e2be74; }
  .inner { padding: 40px 36px 36px; }
  .brand { display: flex; align-items: center; gap: 12px; margin-bottom: 28px; }
  .brand img { height: 44px; }
  .brand b { display: block; font-size: 1.15rem; letter-spacing: .02em; line-height: 1; }
  .brand small { display: block; font-size: .62rem; letter-spacing: .24em; text-transform: uppercase; color: #545b67; margin-top: 4px; }
  h1 { font-family: Archivo, "Arial Narrow", sans-serif; font-weight: 850; font-stretch: 78%; font-size: 2.2rem; line-height: .95; text-transform: uppercase; margin-bottom: 10px; }
  h1 span { background: #db4a47; color: #fff; padding: 0 .12em; }
  p { color: #4a515c; line-height: 1.5; margin-bottom: 24px; }
  label { display: block; font-weight: 700; font-size: .9rem; margin-bottom: 6px; }
  input { width: 100%; font: inherit; font-size: 1rem; padding: 14px 16px; border: 2px solid #c9ced6; background: #f4f6f8; outline: none; }
  input:focus { border-color: #3f7ec2; background: #fff; }
  button { width: 100%; margin-top: 16px; padding: 15px; border: 0; cursor: pointer; font: inherit; font-weight: 700; font-size: 1rem; background: #e2be74; color: #0b0b0c; }
  button:hover { background: #0b0b0c; color: #fff; }
  .error { background: #fbced1; color: #8e111a; padding: 10px 14px; font-weight: 700; font-size: .92rem; margin-bottom: 16px; }
</style>
</head>
<body>
  <main class="card">
    <div class="bar"><span></span><span></span><span></span></div>
    <div class="inner">
      <div class="brand"><img src="/brand/ukap-mark.png" alt="" /><span><b>UKAP</b><small>Foundation</small></span></div>
      <h1>Editor <span>guide</span></h1>
      <p>For UKAP website editors. Enter the password to continue.</p>
      ${error ? '<div class="error" role="alert">Incorrect password. Please try again.</div>' : ''}
      <form method="POST" action="${action}">
        <label for="pw">Password</label>
        <input id="pw" name="password" type="password" autocomplete="current-password" required autofocus />
        <button type="submit">Open the guide</button>
      </form>
    </div>
  </main>
</body>
</html>`
}
