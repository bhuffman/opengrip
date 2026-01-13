import * as React from 'react'
import { cn } from '@/lib/utils'

export const Badge = ({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn(
      'inline-flex items-center rounded-full border border-border/80 bg-panel px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted',
      className
    )}
    {...props}
  />
)
