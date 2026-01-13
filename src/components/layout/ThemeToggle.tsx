import * as React from 'react'
import { Button } from '@/components/ui/button'

const storageKey = 'og-theme'

type Theme = 'light' | 'dark'

function setTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
  window.localStorage.setItem(storageKey, theme)
}

export function ThemeToggle() {
  const [theme, setThemeState] = React.useState<Theme>('light')

  React.useEffect(() => {
    const stored = window.localStorage.getItem(storageKey) as Theme | null
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const initial = stored ?? (prefersDark ? 'dark' : 'light')
    setThemeState(initial)
    setTheme(initial)
  }, [])

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        const next = theme === 'dark' ? 'light' : 'dark'
        setThemeState(next)
        setTheme(next)
      }}
    >
      {theme === 'dark' ? 'Light' : 'Dark'}
    </Button>
  )
}
