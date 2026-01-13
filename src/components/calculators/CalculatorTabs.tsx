import { NavLink } from 'react-router-dom'
import { calculators } from '@/lib/calculators'
import { cn } from '@/lib/utils'
import type { CalculatorId } from '@/lib/state/types'

export function CalculatorTabs({
  activeId,
  getSearchForCalc,
}: {
  activeId: CalculatorId
  getSearchForCalc: (calcId: CalculatorId) => string
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {calculators.map((calc) => (
        <NavLink
          key={calc.id}
          to={`${calc.path}${getSearchForCalc(calc.id)}`}
          className={({ isActive }) =>
            cn(
              'rounded-full border border-border/70 bg-panel px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted transition hover:text-foreground',
              (isActive || calc.id === activeId) && 'border-foreground/60 text-foreground'
            )
          }
        >
          {calc.title}
        </NavLink>
      ))}
    </div>
  )
}
