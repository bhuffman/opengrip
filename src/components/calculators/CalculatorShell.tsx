import * as React from 'react'
import { Container } from '@/components/layout/Container'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CalculatorTabs } from '@/components/calculators/CalculatorTabs'
import type { CalculatorId } from '@/lib/state/types'

type CalculatorShellProps = {
  title: string
  description: string
  calcId: CalculatorId
  getSearchForCalc: (calcId: CalculatorId) => string
  coreBar?: React.ReactNode
  inputs: React.ReactNode
  outputs: React.ReactNode
  assumptions: React.ReactNode
  equations: React.ReactNode
  share?: React.ReactNode
  containerClassName?: string
}

export function CalculatorShell({
  title,
  description,
  calcId,
  getSearchForCalc,
  coreBar,
  inputs,
  outputs,
  assumptions,
  equations,
  share,
  containerClassName,
}: CalculatorShellProps) {
  const [showAssumptions, setShowAssumptions] = React.useState(true)
  const [showEquations, setShowEquations] = React.useState(false)

  React.useEffect(() => {
    if (typeof document === 'undefined') return
    document.title = `${title} — OpenGrip`
    const meta = document.querySelector('meta[name=\"description\"]')
    if (meta) meta.setAttribute('content', description)
  }, [title, description])

  return (
    <Container className={cn('py-10', containerClassName)}>
      <div className="space-y-6">
        <CalculatorTabs activeId={calcId} getSearchForCalc={getSearchForCalc} />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold">{title}</h1>
            <p className="mt-2 text-muted">{description}</p>
          </div>
          {share ? <div className="flex items-center gap-2">{share}</div> : null}
        </div>
        {coreBar ? <div>{coreBar}</div> : null}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card className="space-y-4">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Inputs</div>
            {inputs}
          </Card>
          <div className="space-y-4">{outputs}</div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Assumptions</div>
              <Button variant="ghost" size="sm" onClick={() => setShowAssumptions((prev) => !prev)}>
                {showAssumptions ? 'Hide' : 'Show'}
              </Button>
            </div>
            <div className={cn('text-sm text-muted', !showAssumptions && 'hidden')}>{assumptions}</div>
          </Card>
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Equations</div>
              <Button variant="ghost" size="sm" onClick={() => setShowEquations((prev) => !prev)}>
                {showEquations ? 'Hide' : 'Show'}
              </Button>
            </div>
            <div className={cn('text-sm text-muted', !showEquations && 'hidden')}>{equations}</div>
          </Card>
        </div>
      </div>
    </Container>
  )
}
