import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { remark } from 'remark'
import strip from 'strip-markdown'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

const navRaw = await readFile(path.join(root, 'content', '_nav.json'), 'utf-8')
const nav = JSON.parse(navRaw)

const processor = remark().use(strip)

const entries = []

for (const section of nav) {
  for (const item of section.items) {
    const filePath = path.join(root, item.path)
    const raw = await readFile(filePath, 'utf-8')
    const processed = await processor.process(raw)
    const text = String(processed).replace(/\s+/g, ' ').trim()
    const excerpt = text.split('. ').slice(0, 2).join('. ')

    entries.push({
      slug: item.slug,
      title: item.title,
      section: section.section,
      excerpt,
      body: text,
    })
  }
}

const outputPath = path.join(root, 'public', 'search-index.json')
await writeFile(outputPath, JSON.stringify(entries, null, 2))
console.log(`Wrote ${entries.length} entries to ${outputPath}`)
