import { siteConfig } from '@/lib/site'
import { Card } from '@/components/ui/card'

export function ContributePage() {
  return (
    <div className="py-10">
      <div className="mx-auto w-full max-w-4xl px-4 md:px-6">
        <div className="space-y-4">
          <h1 className="font-display text-3xl font-semibold">Contribute</h1>
          <p className="text-muted">
            OpenGrip is governed in Git. Changes happen through pull requests with documented rationale.
          </p>
        </div>
        <div className="mt-6 grid gap-4">
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">Workflow</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted">
              <li>Fork the repo and create a branch for your change.</li>
              <li>Update Markdown under content/ or calculator logic under src/lib/physics/.</li>
              <li>Explain assumptions and references in your PR description.</li>
              <li>Link to any trade study or measurement data.</li>
            </ol>
          </Card>
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">Discuss changes</h2>
            <p className="mt-2 text-sm text-muted">
              Use GitHub issues for proposals. Docs link back to issues by slug label for ongoing discussion.
            </p>
            <a
              href={`${siteConfig.repoUrl}/issues`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-block text-sm font-semibold text-foreground underline"
            >
              Open GitHub issues
            </a>
          </Card>
        </div>
      </div>
    </div>
  )
}
