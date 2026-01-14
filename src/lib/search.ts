import navData from '../../content/_nav.json'

export type SearchEntry = {
  slug: string
  title: string
  section: string
  excerpt: string
  body: string
}

type NavItem = {
  title: string
  slug: string
  path: string
}

type NavSection = {
  section: string
  items: NavItem[]
}

const nav = navData as NavSection[]
const docModules = import.meta.glob('/content/**/*.md', { as: 'raw' })

let cached: SearchEntry[] | null = null

function normalizeText(raw: string) {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_~\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function buildFallbackIndex(): Promise<SearchEntry[]> {
  const entries: SearchEntry[] = []

  for (const section of nav) {
    for (const item of section.items) {
      const loader = docModules[`/${item.path}`]
      if (!loader) continue
      const raw = (await loader()) as string
      const text = normalizeText(raw)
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

  return entries
}

export async function loadSearchIndex(): Promise<SearchEntry[]> {
  if (cached) return cached
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}search-index.json`)
    if (response.ok) {
      const data = (await response.json()) as SearchEntry[]
      cached = data
      return data
    }
  } catch {
    // Fall through to local index build.
  }
  const fallback = await buildFallbackIndex()
  cached = fallback
  return fallback
}

export function searchDocs(entries: SearchEntry[], query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return []

  return entries
    .map((entry) => {
      const titleMatch = entry.title.toLowerCase().includes(q)
      const bodyMatch = entry.body.toLowerCase().includes(q)
      let score = 0
      if (titleMatch) score += 5
      if (bodyMatch) score += 2
      if (entry.slug.toLowerCase().includes(q)) score += 1
      return { entry, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
}
