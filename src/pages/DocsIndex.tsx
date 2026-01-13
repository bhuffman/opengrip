import { Link } from 'react-router-dom'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { nav } from '@/lib/docs'

export function DocsIndex() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Documentation</h1>
        <p className="mt-2 text-muted">
          Canonical rules, principles, and trade studies for OpenGrip builds. Every page links to source and version.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {nav.map((section) => (
          <Card key={section.section}>
            <CardHeader>
              <CardTitle>{section.section}</CardTitle>
            </CardHeader>
            <div className="space-y-2 text-sm text-muted">
              {section.items.map((item) => (
                <Link key={item.slug} to={`/docs/${item.slug}`} className="block hover:text-foreground">
                  {item.title}
                </Link>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <Card className="flex flex-col items-start gap-3">
        <div className="text-sm text-muted">Looking for rationale and math?</div>
        <Button asChild>
          <Link to="/calculators">Go to Calculators</Link>
        </Button>
      </Card>
    </div>
  )
}
