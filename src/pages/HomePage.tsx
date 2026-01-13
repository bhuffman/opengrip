import { Link } from 'react-router-dom'
import { Container } from '@/components/layout/Container'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export function HomePage() {
  return (
    <div>
      <section className="border-b border-border/70">
        <Container className="grid gap-10 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-6">
            <Badge>Open docs + calculators</Badge>
            <h1 className="font-display text-4xl font-semibold leading-tight md:text-5xl">
              OpenGrip is a transparent engineering rulebook for open vehicle builds.
            </h1>
            <p className="max-w-2xl text-lg text-muted">
              Canonical docs, explicit trade studies, and deterministic calculators. Every claim links back to source and
              version.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/docs">Read the docs</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/calculators">Explore calculators</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-2xl border border-border/80 bg-panel/80 p-6 shadow-glow">
            <div className="space-y-4 text-sm text-muted">
              <div className="text-xs uppercase tracking-[0.3em]">Principles snapshot</div>
              <div className="text-2xl font-semibold text-foreground">Credibility over hype.</div>
              <p>Assumptions and equations are visible by default. If we cannot show the math, it is not OpenGrip.</p>
              <div className="grid gap-3 text-xs">
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <span>Versioned docs</span>
                  <span className="text-foreground">Commit-linked</span>
                </div>
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <span>Calculators</span>
                  <span className="text-foreground">Pure functions</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Governance</span>
                  <span className="text-foreground">PR-based</span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>
      <section className="py-12">
        <Container className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Canonical docs</CardTitle>
            </CardHeader>
            <p className="text-sm text-muted">
              Principles, rules, trade studies, and build guides authored in Markdown and rendered with anchors,
              search, and syntax highlighting.
            </p>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Transparent versions</CardTitle>
            </CardHeader>
            <p className="text-sm text-muted">
              Every deployment is tied to a git commit. Changelog summaries and diff views keep governance visible.
            </p>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Engineering calculators</CardTitle>
            </CardHeader>
            <p className="text-sm text-muted">
              Shareable URLs, explicit assumptions, and JSON exports. Built on a shared physics library with tests.
            </p>
          </Card>
        </Container>
      </section>
      <section className="py-12">
        <Container className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div className="space-y-4">
            <div className="text-xs uppercase tracking-[0.3em] text-muted">Latest tools</div>
            <h2 className="font-display text-3xl font-semibold">Run the core tradeoffs quickly.</h2>
            <p className="text-muted">
              Explore CG load transfer, traction envelopes, and gearing sanity checks. Everything runs client-side.
            </p>
            <Button asChild>
              <Link to="/calculators">Launch calculators</Link>
            </Button>
          </div>
          <div className="grid gap-4">
            <Card className="border-accent/40">
              <CardHeader>
                <CardTitle>CG & Load Transfer</CardTitle>
              </CardHeader>
              <p className="text-sm text-muted">Quantify ride height and track impact on lateral load transfer.</p>
            </Card>
            <Card className="border-accent-2/40">
              <CardHeader>
                <CardTitle>Power-to-Weight</CardTitle>
              </CardHeader>
              <p className="text-sm text-muted">See where traction ends and power begins.</p>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Gearing Sanity</CardTitle>
              </CardHeader>
              <p className="text-sm text-muted">Validate shift drops and top-speed alignment.</p>
            </Card>
          </div>
        </Container>
      </section>
    </div>
  )
}
