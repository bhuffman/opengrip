export type SearchEntry = {
  slug: string
  title: string
  section: string
  excerpt: string
  body: string
}

let cached: SearchEntry[] | null = null

export async function loadSearchIndex(): Promise<SearchEntry[]> {
  if (cached) return cached
  const response = await fetch(`${import.meta.env.BASE_URL}search-index.json`)
  if (!response.ok) {
    throw new Error('Search index unavailable')
  }
  const data = (await response.json()) as SearchEntry[]
  cached = data
  return data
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
