import type { CalculatorId } from '@/lib/state/types'

export type CalculatorMeta = {
  id: CalculatorId
  title: string
  description: string
  path: string
}

export const calculators: CalculatorMeta[] = [
  {
    id: 'cg-load-transfer',
    title: 'CG & Load Transfer',
    description: 'Quantify lateral load transfer, wheel loads, and ride height sensitivity.',
    path: '/calculators/cg-load-transfer',
  },
  {
    id: 'accel-envelope',
    title: 'Accel Envelope',
    description: 'Compare traction-limited vs power-limited acceleration regions.',
    path: '/calculators/accel-envelope',
  },
  {
    id: 'gearing',
    title: 'Gearing Sanity Checker',
    description: 'Validate redline speeds, shift drops, and final drive targets.',
    path: '/calculators/gearing',
  },
  {
    id: 'bom-tree',
    title: 'BOM Tree Layout',
    description: 'Drag and align chassis BOM nodes on a shared X scale.',
    path: '/calculators/bom-tree',
  },
]

export function getCalculatorMeta(id: CalculatorId) {
  return calculators.find((calc) => calc.id === id)
}
