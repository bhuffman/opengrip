import { Card } from '@/components/ui/card'
import { siteConfig } from '@/lib/site'

export function AboutPage() {
  return (
    <div className="py-10">
      <div className="mx-auto w-full max-w-4xl px-4 md:px-6">
        <div className="space-y-4">
          <h1 className="font-display text-3xl font-semibold">About OpenGrip</h1>
          <p className="text-muted">
            OpenGrip publishes transparent, versioned engineering documentation for open vehicle builds.
          </p>
        </div>
        <div className="mt-6 grid gap-4">
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">Licensing</h2>
            <p className="mt-2 text-sm text-muted">Docs: {siteConfig.docsLicense}. Code: {siteConfig.codeLicense}.</p>
          </Card>
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">Governance</h2>
            <p className="mt-2 text-sm text-muted">
              All changes are proposed via pull requests and tracked by commit hash and changelog entries.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
