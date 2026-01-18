import type { RouteObject } from 'react-router-dom'
import { RootLayout } from '@/layouts/RootLayout'
import { DocsLayout } from '@/layouts/DocsLayout'
import { HomePage } from '@/pages/HomePage'
import { DocsIndex } from '@/pages/DocsIndex'
import { DocPage } from '@/pages/DocPage'
import { DocsChanges } from '@/pages/DocsChanges'
import { CalculatorsIndex } from '@/pages/CalculatorsIndex'
import { CgCalculator } from '@/pages/CgCalculator'
import { PowerWeightCalculator } from '@/pages/PowerWeightCalculator'
import { GearingCalculator } from '@/pages/GearingCalculator'
import { BomTreeCalculatorPage } from '@/pages/BomTreeCalculator'
import { ChangelogPage } from '@/pages/ChangelogPage'
import { ContributePage } from '@/pages/ContributePage'
import { AboutPage } from '@/pages/AboutPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'docs',
        element: <DocsLayout />,
        children: [
          { index: true, element: <DocsIndex /> },
          { path: 'changes', element: <DocsChanges /> },
          { path: '*', element: <DocPage /> },
        ],
      },
      { path: 'calculators', element: <CalculatorsIndex /> },
      { path: 'calculators/cg-load-transfer', element: <CgCalculator /> },
      { path: 'calculators/accel-envelope', element: <PowerWeightCalculator /> },
      { path: 'calculators/power-weight', element: <PowerWeightCalculator /> },
      { path: 'calculators/gearing', element: <GearingCalculator /> },
      { path: 'calculators/bom-tree', element: <BomTreeCalculatorPage /> },
      { path: 'changelog', element: <ChangelogPage /> },
      { path: 'contribute', element: <ContributePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
