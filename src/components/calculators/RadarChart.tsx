import { scaleLinear } from 'd3-scale'
import { lineRadial, curveLinearClosed } from 'd3-shape'

export type RadarSeries = {
  label: string
  values: number[]
  color: string
}

type RadarChartProps = {
  axes: string[]
  series: RadarSeries[]
  maxValue: number
  size?: number
}

export function RadarChart({ axes, series, maxValue, size = 260 }: RadarChartProps) {
  const radius = size / 2 - 16
  const angleStep = (Math.PI * 2) / axes.length
  const scale = scaleLinear().domain([0, maxValue]).range([0, radius])

  const radialLine = lineRadial<number>()
    .angle((_: number, index: number) => index * angleStep)
    .radius((value: number) => scale(value))
    .curve(curveLinearClosed)

  const rings = [0.25, 0.5, 0.75, 1]

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-sm">
      <g transform={`translate(${size / 2} ${size / 2})`}>
        {rings.map((ratio) => (
          <circle
            key={`ring-${ratio}`}
            r={radius * ratio}
            fill="none"
            stroke="rgb(var(--border))"
            strokeDasharray="2 4"
          />
        ))}
        {axes.map((axis, index) => {
          const angle = index * angleStep - Math.PI / 2
          const x = Math.cos(angle) * radius
          const y = Math.sin(angle) * radius
          return (
            <g key={axis}>
              <line x1={0} y1={0} x2={x} y2={y} stroke="rgb(var(--border))" />
              <text
                x={Math.cos(angle) * (radius + 12)}
                y={Math.sin(angle) * (radius + 12)}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={10}
                fill="rgb(var(--muted))"
              >
                {axis}
              </text>
            </g>
          )
        })}
        {series.map((entry) => {
          const path = radialLine(entry.values) || undefined
          return (
            <path
              key={entry.label}
              d={path}
              fill={entry.color}
              fillOpacity={0.15}
              stroke={entry.color}
              strokeWidth={2}
            />
          )
        })}
      </g>
    </svg>
  )
}
