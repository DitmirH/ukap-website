/**
 * Copies the files the Azure Functions share with the rest of the repo into src/shared/
 * (Azure only deploys this azure-api folder). Runs automatically before deploy.
 *   ../api/contact.js            → src/shared/contact-handler.js  (same code Vercel runs)
 *   ../shared/editorGuide.js     → src/shared/editorGuide.js      (password page + cookie logic)
 *   ../studio/EDITOR-MANUAL.html → src/shared/editor-guide.html   (the editor guide itself)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const apiRoot = path.resolve(here, '..')
const repoRoot = path.resolve(apiRoot, '..')
const out = path.join(apiRoot, 'src', 'shared')

const files = [
  ['api/contact.js', 'contact-handler.js'],
  ['shared/editorGuide.js', 'editorGuide.js'],
  ['studio/EDITOR-MANUAL.html', 'editor-guide.html'],
]

fs.mkdirSync(out, { recursive: true })
let copied = 0
for (const [from, to] of files) {
  const src = path.join(repoRoot, from)
  if (!fs.existsSync(src)) {
    // During Azure's own build the rest of the repo may not be visible; the files were copied by the workflow step.
    if (!fs.existsSync(path.join(out, to))) throw new Error(`Missing ${from} and no prepared copy in src/shared/`)
    continue
  }
  fs.copyFileSync(src, path.join(out, to))
  copied++
}
console.log(`azure-api: prepared ${copied} shared file(s) in src/shared/`)
