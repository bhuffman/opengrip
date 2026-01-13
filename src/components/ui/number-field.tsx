import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type NumberFieldProps = {
  label: string
  value: number
  onChange: (value: number) => void
  unit?: string
  help?: string
  step?: number
  min?: number
  max?: number
  className?: string
}

export function NumberField({
  label,
  value,
  onChange,
  unit,
  help,
  step = 1,
  min,
  max,
  className,
}: NumberFieldProps) {
  return (
    <label className={cn('flex flex-col gap-2 text-sm text-muted', className)}>
      <span className="flex items-center justify-between text-xs uppercase tracking-[0.2em]">
        {label}
        {unit ? <span className="text-[0.65rem] text-muted/80">{unit}</span> : null}
      </span>
      <Input
        type="number"
        value={Number.isFinite(value) ? value : ''}
        onChange={(event) => onChange(Number(event.target.value))}
        step={step}
        min={min}
        max={max}
      />
      {help ? <span className="text-xs text-muted/70">{help}</span> : null}
    </label>
  )
}
