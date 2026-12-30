// Fails if the build references files it did not emit.
// A single missing precache URL stops the service worker from installing,
// and `vite preview` hides the problem by answering 200 with index.html.
// Run after `npm run build`: node scripts/verify-dist.mjs [distDir]
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dist = process.argv[2] ?? 'dist'

function read(file) {
  const path = join(dist, file)
  if (!existsSync(path)) {
    console.error(`✗ ${path} does not exist`)
    process.exit(1)
  }
  return readFileSync(path, 'utf8')
}

const precached = [...read('sw.js').matchAll(/\burl:\s*"([^"]+)"/g)].map((m) => m[1])
const linked = [...read('index.html').matchAll(/\b(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1])
const manifest = JSON.parse(
  existsSync(join(dist, 'manifest.webmanifest')) ? read('manifest.webmanifest') : '{}',
)
const icons = (manifest.icons ?? []).map((icon) => icon.src)

if (precached.length === 0) {
  console.error('✗ No precache entries found in sw.js; the check cannot read this format')
  process.exit(1)
}

const urls = new Set(
  ['manifest.webmanifest', ...precached, ...linked, ...icons].map((url) => url.replace(/^\//, '')),
)
const missing = [...urls].filter((url) => !existsSync(join(dist, url)))

if (missing.length > 0) {
  for (const url of missing) console.error(`✗ Referenced but not in ${dist}: ${url}`)
  process.exit(1)
}
console.log(`✓ All ${urls.size} referenced files exist in ${dist}`)
