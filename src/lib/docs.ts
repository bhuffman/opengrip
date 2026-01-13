import navData from '../../content/_nav.json'

export type NavItem = {
  title: string
  slug: string
  path: string
}

export type NavSection = {
  section: string
  items: NavItem[]
}

export const nav = navData as NavSection[]

export const flatNav = nav.flatMap((section) =>
  section.items.map((item) => ({ ...item, section: section.section }))
)

const docModules = import.meta.glob('/content/**/*.md', { as: 'raw', eager: true })

export function getDocBySlug(slug: string) {
  const entry = flatNav.find((item) => item.slug === slug)
  if (!entry) {
    return null
  }
  const content = docModules[`/${entry.path}`]
  if (!content || typeof content !== 'string') {
    return null
  }
  return { ...entry, content }
}
