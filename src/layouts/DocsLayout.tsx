import { Outlet } from 'react-router-dom'
import { Container } from '@/components/layout/Container'
import { DocsSidebar } from '@/components/docs/DocsSidebar'

export function DocsLayout() {
  return (
    <Container className="py-10">
      <div className="grid gap-8 md:grid-cols-[240px_minmax(0,1fr)]">
        <DocsSidebar />
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </Container>
  )
}
