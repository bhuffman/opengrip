import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ToggleOption<T extends string> = {
  value: T
  label: string
}

type ToggleGroupProps<T extends string> = {
  value: T
  options: ToggleOption<T>[]
  onChange: (value: T) => void
  className?: string
}

export function ToggleGroup<T extends string>({ value, options, onChange, className }: ToggleGroupProps<T>) {
  return (
    <div className={cn('inline-flex items-center gap-2', className)} role="group">
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={option.value === value ? 'default' : 'outline'}
          onClick={() => onChange(option.value)}
          aria-pressed={option.value === value}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}
