import { Card } from '@/components/ui/card'

export function DocsChanges() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold">What Changed</h1>
      <p className="text-muted">
        This page will surface doc-level diffs between releases, highlighting edits, additions, and removals.
      </p>
      <Card>
        <p className="text-sm text-muted">Design placeholder: doc diff list with filterable categories.</p>
      </Card>
    </div>
  )
}
