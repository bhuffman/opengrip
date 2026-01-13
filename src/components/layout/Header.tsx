import { NavLink, Link } from 'react-router-dom'
import { Container } from '@/components/layout/Container'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { cn } from '@/lib/utils'

const navLinks = [
  { to: '/docs', label: 'Docs' },
  { to: '/calculators', label: 'Calculators' },
  { to: '/changelog', label: 'Changelog' },
  { to: '/contribute', label: 'Contribute' },
  { to: '/about', label: 'About' },
]

export function Header() {
  return (
    <header className="border-b border-border/70 bg-panel/60 backdrop-blur">
      <Container className="flex flex-col items-start justify-between gap-3 py-3 md:h-16 md:flex-row md:items-center">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-6">
          <Link to="/" className="font-display text-lg font-semibold tracking-[0.12em] uppercase">
            OpenGrip
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-xs text-muted md:gap-4 md:text-sm">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn('transition-colors hover:text-foreground', isActive && 'text-foreground')
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
        </div>
      </Container>
    </header>
  )
}
