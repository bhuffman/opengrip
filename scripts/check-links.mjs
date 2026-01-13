import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const contentRoot = path.join(root, 'content')

async function listMarkdown(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await listMarkdown(fullPath)))
      continue
    }
    if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(fullPath)
    }
  }

  return files
}

const linkPattern = /\[[^\]]+\]\(([^)]+)\)/g
const markdownFiles = await listMarkdown(contentRoot)
const errors = []

for (const file of markdownFiles) {
  const raw = await readFile(file, 'utf-8')
  const matches = [...raw.matchAll(linkPattern)]

  for (const match of matches) {
    const href = match[1].trim()
    if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('#')) {
      continue
    }

    const [pathPart] = href.split('#')
    if (!pathPart) continue

    const resolved = path.resolve(path.dirname(file), pathPart)
    const hasExtension = path.extname(resolved) !== ''
    const candidate = hasExtension ? resolved : `${resolved}.md`

    try {
      await readFile(candidate)
    } catch {
      errors.push(`${path.relative(root, file)} -> ${href}`)
    }
  }
}

if (errors.length) {
  console.error('Broken internal links:')
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log('All internal markdown links resolved.')
