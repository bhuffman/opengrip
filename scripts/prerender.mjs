import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const clientDist = path.join(root, 'dist')
const serverEntry = path.join(root, 'dist', 'server', 'entry-server.js')

const template = await readFile(path.join(clientDist, 'index.html'), 'utf-8')
const { render } = await import(pathToFileURL(serverEntry).href)

const navRaw = await readFile(path.join(root, 'content', '_nav.json'), 'utf-8')
const nav = JSON.parse(navRaw)

const docRoutes = nav.flatMap((section) =>
  section.items.map((item) => `/docs/${item.slug}`)
)

const routes = [
  '/',
  '/docs',
  '/docs/changes',
  ...docRoutes,
  '/calculators',
  '/calculators/cg-load-transfer',
  '/calculators/accel-envelope',
  '/calculators/power-weight',
  '/calculators/gearing',
  '/changelog',
  '/contribute',
  '/about',
]

for (const route of routes) {
  const { html } = await render(route)
  const page = template.replace('<!--app-html-->', html)

  const normalizedRoute = route.replace(/^\//, '')
  const filePath =
    route === '/' ? path.join(clientDist, 'index.html') : path.join(clientDist, normalizedRoute, 'index.html')
  const dir = path.dirname(filePath)
  await mkdir(dir, { recursive: true })
  await writeFile(filePath, page)
  console.log(`Rendered ${route}`)
}
