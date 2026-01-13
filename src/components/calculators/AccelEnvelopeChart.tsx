import type { AccelPoint } from '@/lib/physics/power'
import type { UnitSystem } from '@/components/ui/unit-toggle'
import { G, kphToMph } from '@/lib/physics/units'
import { formatNumber } from '@/lib/format'

type AccelEnvelopeChartProps = {
  points: AccelPoint[]
  vCross_mps: number
  cursorSpeedMps: number
  unitSystem: UnitSystem
  showNet: boolean
}

export function AccelEnvelopeChart({
  points,
  vCross_mps,
  cursorSpeedMps,
  unitSystem,
  showNet,
}: AccelEnvelopeChartProps) {
  const width = 560
  const height = 360
  const padding = 36
  const maxV = points.length ? points[points.length - 1].v_mps : 1
  const maxA = Math.max(
    ...points.map((point) => Math.max(point.a_trac_mps2, point.a_power_mps2, point.a_net_mps2)),
    1
  )
  const plotMaxA = maxA * 1.1

  const toX = (v: number) => padding + (v / maxV) * (width - padding * 2)
  const toY = (a: number) => height - padding - (a / plotMaxA) * (height - padding * 2)

  const powerPath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${toX(point.v_mps)} ${toY(point.a_power_mps2)}`)
    .join(' ')

  const netPath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${toX(point.v_mps)} ${toY(point.a_net_mps2)}`)
    .join(' ')

  const vCrossX = toX(Math.min(vCross_mps, maxV))
  const cursorX = toX(Math.min(Math.max(cursorSpeedMps, 0), maxV))

  const maxSpeedLabel = unitSystem === 'imperial' ? `${formatNumber(kphToMph(maxV * 3.6), 0)} mph` : `${formatNumber(maxV * 3.6, 0)} km/h`

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-none">
      <rect
        x={padding}
        y={padding}
        width={Math.max(vCrossX - padding, 0)}
        height={height - padding * 2}
        fill="rgba(59, 130, 246, 0.08)"
      />
      <rect
        x={vCrossX}
        y={padding}
        width={Math.max(width - padding - vCrossX, 0)}
        height={height - padding * 2}
        fill="rgba(14, 116, 144, 0.08)"
      />
      <rect
        x={padding}
        y={padding}
        width={width - padding * 2}
        height={height - padding * 2}
        fill="none"
        stroke="rgb(var(--border))"
      />
      <path d={powerPath} fill="none" stroke="rgb(var(--accent))" strokeWidth={2} />
      <line
        x1={padding}
        y1={toY(points[0]?.a_trac_mps2 ?? 0)}
        x2={width - padding}
        y2={toY(points[0]?.a_trac_mps2 ?? 0)}
        stroke="rgb(var(--accent-2))"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      {showNet ? <path d={netPath} fill="none" stroke="rgb(var(--foreground))" strokeWidth={2.5} /> : null}
      <line x1={vCrossX} y1={padding} x2={vCrossX} y2={height - padding} stroke="rgb(var(--border))" />
      <line
        x1={cursorX}
        y1={padding}
        x2={cursorX}
        y2={height - padding}
        stroke="rgb(var(--foreground))"
        strokeDasharray="3 4"
      />
      <text x={padding} y={height - 6} fontSize={10} fill="rgb(var(--muted))">
        0
      </text>
      <text x={width - padding} y={height - 6} fontSize={10} textAnchor="end" fill="rgb(var(--muted))">
        {maxSpeedLabel}
      </text>
      <text x={padding} y={padding - 8} fontSize={10} fill="rgb(var(--muted))">
        {formatNumber(plotMaxA / G, 1)} g
      </text>
    </svg>
  )
}
