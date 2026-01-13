import * as React from 'react'
import { NavLink } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { nav } from '@/lib/docs'
import { loadSearchIndex, searchDocs } from '@/lib/search'
import { cn } from '@/lib/utils'

export function DocsSidebar() {
  const [query, setQuery] = React.useState('')
  const [entries, setEntries] = React.useState<Awaited<ReturnType<typeof loadSearchIndex>>>([])

  React.useEffect(() => {
    let mounted = true
    loadSearchIndex()
      .then((data) => {
        if (mounted) setEntries(data)
      })
      .catch(() => {
        if (mounted) setEntries([])
      })
    return () => {
      mounted = false
    }
  }, [])

  const results = query.trim() ? searchDocs(entries, query) : []

  return (
    <aside className="space-y-6">
      <div className="rounded-xl border border-border/70 bg-panel/70 p-4">
        <label className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
          Search docs
        </label>
        <Input
          className="mt-3"
          placeholder="Search principles, rules, math..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {results.length > 0 ? (
          <div className="mt-4 space-y-2 text-xs">
            {results.map((result) => (
              <NavLink
                key={result.entry.slug}
                to={`/docs/${result.entry.slug}`}
                className="block rounded-md border border-border/70 bg-background/60 px-3 py-2 text-muted transition hover:border-foreground/40 hover:text-foreground"
              >
                <div className="text-[0.7rem] uppercase tracking-[0.2em] text-muted/70">
                  {result.entry.section}
                </div>
                <div className="text-sm font-semibold text-foreground">{result.entry.title}</div>
                <div className="text-xs text-muted/80">{result.entry.excerpt}</div>
              </NavLink>
            ))}
          </div>
        ) : null}
      </div>
      <div className="space-y-4">
        {nav.map((section) => (
          <div key={section.section}>
            <div className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-muted">
              {section.section}
            </div>
            <div className="space-y-1">
              {section.items.map((item) => (
                <NavLink
                  key={item.slug}
                  to={`/docs/${item.slug}`}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-md border border-transparent px-3 py-2 text-sm text-muted transition hover:border-border/70 hover:text-foreground',
                      isActive && 'border-border/80 bg-panel/70 text-foreground'
                    )
                  }
                >
                  {item.title}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  )
}
