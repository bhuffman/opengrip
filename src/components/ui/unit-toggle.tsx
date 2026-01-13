import { Button } from '@/components/ui/button'

export type UnitSystem = 'metric' | 'imperial'

type UnitToggleProps = {
  value: UnitSystem
  onChange: (next: UnitSystem) => void
}

export function UnitToggle({ value, onChange }: UnitToggleProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant={value === 'metric' ? 'default' : 'outline'}
        onClick={() => onChange('metric')}
      >
        Metric
      </Button>
      <Button
        type="button"
        size="sm"
        variant={value === 'imperial' ? 'default' : 'outline'}
        onClick={() => onChange('imperial')}
      >
        Imperial
      </Button>
    </div>
  )
}
