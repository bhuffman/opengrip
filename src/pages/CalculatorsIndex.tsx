import { Link } from 'react-router-dom'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { calculators } from '@/lib/calculators'

export function CalculatorsIndex() {
  return (
    <div className="py-10">
      <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
        <div className="space-y-4">
          <h1 className="font-display text-3xl font-semibold">Calculators</h1>
          <p className="text-muted">
            Deterministic, reproducible tools built on shared physics functions. All inputs are shareable by URL.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {calculators.map((calc) => (
            <Card key={calc.id} className="flex flex-col justify-between gap-4">
              <div>
                <CardHeader>
                  <CardTitle>{calc.title}</CardTitle>
                </CardHeader>
                <p className="text-sm text-muted">{calc.description}</p>
              </div>
              <Button asChild>
                <Link to={calc.path}>Open calculator</Link>
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
