import * as React from 'react'
import { Button } from '@/components/ui/button'

export type ShareControlsProps = {
  query: string
  payload: Record<string, unknown>
}

export function ShareControls({ query, payload }: ShareControlsProps) {
  const [status, setStatus] = React.useState<string | null>(null)
  const link =
    typeof window === 'undefined'
      ? `/?${query}`
      : `${window.location.origin}${window.location.pathname}?${query}`

  async function copy(text: string, label: string) {
    if (typeof navigator === 'undefined') return
    try {
      await navigator.clipboard.writeText(text)
      setStatus(label)
      setTimeout(() => setStatus(null), 1500)
    } catch {
      setStatus('Copy failed')
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        type="button"
        onClick={() => copy(link, 'Link copied')}
      >
        Copy link
      </Button>
      <Button
        variant="outline"
        size="sm"
        type="button"
        onClick={() => copy(JSON.stringify(payload, null, 2), 'JSON copied')}
      >
        Copy JSON
      </Button>
      {status ? <span className="text-xs text-muted">{status}</span> : null}
    </div>
  )
}
