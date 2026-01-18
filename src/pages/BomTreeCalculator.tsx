import * as React from 'react'
import { Container } from '@/components/layout/Container'
import { CalculatorTabs } from '@/components/calculators/CalculatorTabs'
import { BomTreeCalculator } from '@/components/calculators/BomTreeCalculator'
import type { DataSet } from '@/lib/physics/evaluationEngine'
import { useCalculatorState } from '@/lib/state/useCalculatorState'
import sampleChassis from '@/lib/sample_chassis.json'

const TITLE = 'BOM Tree Layout'
const DESCRIPTION = 'Align chassis BOM nodes on a shared X scale, then drag to update offsets.'
const DATASET = sampleChassis as DataSet

export function BomTreeCalculatorPage() {
  const { getSearchForCalc } = useCalculatorState('bom-tree')

  React.useEffect(() => {
    if (typeof document === 'undefined') return
    document.title = `${TITLE} — OpenGrip`
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', DESCRIPTION)
  }, [DESCRIPTION, TITLE])

  return (
    <Container className="py-10">
      <div className="space-y-6">
        <CalculatorTabs activeId="bom-tree" getSearchForCalc={getSearchForCalc} />
        <div>
          <h1 className="font-display text-3xl font-semibold">{TITLE}</h1>
          <p className="mt-2 text-muted">{DESCRIPTION}</p>
        </div>
        <BomTreeCalculator dataset={DATASET} />
      </div>
    </Container>
  )
}
