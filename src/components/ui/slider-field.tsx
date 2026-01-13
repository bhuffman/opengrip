import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type SliderFieldProps = {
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

export function SliderField({
  label,
  value,
  onChange,
  unit,
  help,
  step = 1,
  min = 0,
  max = 100,
  className,
}: SliderFieldProps) {
  return (
    <label className={cn('flex flex-col gap-2 text-sm text-muted', className)}>
      <span className="flex items-center justify-between text-xs uppercase tracking-[0.2em]">
        {label}
        {unit ? <span className="text-[0.65rem] text-muted/80">{unit}</span> : null}
      </span>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-border/80"
        />
        <Input
          type="number"
          value={Number.isFinite(value) ? value : ''}
          onChange={(event) => onChange(Number(event.target.value))}
          step={step}
          min={min}
          max={max}
          className="min-w-[6.5rem] w-28 tabular-nums"
        />
      </div>
      {help ? <span className="text-xs text-muted/70">{help}</span> : null}
    </label>
  )
}
