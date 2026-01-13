import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalculatorShell } from '@/components/calculators/CalculatorShell'
import { ShareControls } from '@/components/calculators/ShareControls'
import { Card, CardHeader, CardTitle, CardValue } from '@/components/ui/card'
import { SliderField } from '@/components/ui/slider-field'
import { NumberField } from '@/components/ui/number-field'
import { UnitToggle, type UnitSystem } from '@/components/ui/unit-toggle'
import { calcCgLoadTransfer } from '@/lib/physics/cg'
import { mmToIn, inToMm, kgToLb, lbToKg } from '@/lib/physics/units'
import { formatForce, formatNumber } from '@/lib/format'
import { buildMeta } from '@/lib/site'

function getNumber(params: URLSearchParams, key: string, fallback: number) {
  const raw = params.get(key)
  const value = raw ? Number(raw) : Number.NaN
  return Number.isFinite(value) ? value : fallback
}

export function CgCalculator() {
  const [searchParams, setSearchParams] = useSearchParams()

  const [unitSystem, setUnitSystem] = React.useState<UnitSystem>('metric')
  const [wheelbaseMm, setWheelbaseMm] = React.useState(() => getNumber(searchParams, 'wb', 2500))
  const [trackFrontMm, setTrackFrontMm] = React.useState(() => getNumber(searchParams, 'tf', 1600))
  const [trackRearMm, setTrackRearMm] = React.useState(() => getNumber(searchParams, 'tr', 1600))
  const [massKg, setMassKg] = React.useState(() => getNumber(searchParams, 'm', 1200))
  const [cgHeightMm, setCgHeightMm] = React.useState(() => getNumber(searchParams, 'h', 450))
  const [staticWeightFrontPct, setStaticWeightFrontPct] = React.useState(() =>
    getNumber(searchParams, 'wf', 52)
  )
  const [lateralAccelG, setLateralAccelG] = React.useState(() => getNumber(searchParams, 'ay', 1))

  React.useEffect(() => {
    const params = new URLSearchParams()
    params.set('wb', wheelbaseMm.toString())
    params.set('tf', trackFrontMm.toString())
    params.set('tr', trackRearMm.toString())
    params.set('m', massKg.toString())
    params.set('h', cgHeightMm.toString())
    params.set('wf', staticWeightFrontPct.toString())
    params.set('ay', lateralAccelG.toString())
    setSearchParams(params, { replace: true })
  }, [wheelbaseMm, trackFrontMm, trackRearMm, massKg, cgHeightMm, staticWeightFrontPct, lateralAccelG, setSearchParams])

  const output = calcCgLoadTransfer({
    wheelbaseMm,
    trackFrontMm,
    trackRearMm,
    massKg,
    cgHeightMm,
    staticWeightFrontPct,
    lateralAccelG,
  })

  const payload = {
    version: buildMeta.commit,
    buildTime: buildMeta.buildTime,
    inputs: {
      wheelbaseMm,
      trackFrontMm,
      trackRearMm,
      massKg,
      cgHeightMm,
      staticWeightFrontPct,
      lateralAccelG,
    },
    outputs: output,
  }

  const lengthUnit = unitSystem === 'imperial' ? 'in' : 'mm'
  const sensitivityLabel = unitSystem === 'imperial' ? '/ +0.39 in' : '/ +10 mm'
  const massUnit = unitSystem === 'imperial' ? 'lb' : 'kg'

  const toLengthDisplay = (valueMm: number) => (unitSystem === 'imperial' ? mmToIn(valueMm) : valueMm)
  const fromLengthDisplay = (value: number) => (unitSystem === 'imperial' ? inToMm(value) : value)
  const toMassDisplay = (valueKg: number) => (unitSystem === 'imperial' ? kgToLb(valueKg) : valueKg)
  const fromMassDisplay = (value: number) => (unitSystem === 'imperial' ? lbToKg(value) : value)

  return (
    <CalculatorShell
      title="CG & Load Transfer Explorer"
      description="Estimate lateral load transfer with a transparent quasi-static model."
      share={<ShareControls query={searchParams.toString()} payload={payload} />}
      inputs={
        <div className="space-y-4">
          <UnitToggle value={unitSystem} onChange={setUnitSystem} />
          <SliderField
            label="Wheelbase"
            value={toLengthDisplay(wheelbaseMm)}
            onChange={(value) => setWheelbaseMm(fromLengthDisplay(value))}
            unit={lengthUnit}
            min={unitSystem === 'imperial' ? 80 : 2000}
            max={unitSystem === 'imperial' ? 140 : 3500}
          />
          <SliderField
            label="Front track"
            value={toLengthDisplay(trackFrontMm)}
            onChange={(value) => setTrackFrontMm(fromLengthDisplay(value))}
            unit={lengthUnit}
            min={unitSystem === 'imperial' ? 50 : 1200}
            max={unitSystem === 'imperial' ? 90 : 2000}
          />
          <SliderField
            label="Rear track"
            value={toLengthDisplay(trackRearMm)}
            onChange={(value) => setTrackRearMm(fromLengthDisplay(value))}
            unit={lengthUnit}
            min={unitSystem === 'imperial' ? 50 : 1200}
            max={unitSystem === 'imperial' ? 90 : 2000}
          />
          <SliderField
            label="Mass"
            value={toMassDisplay(massKg)}
            onChange={(value) => setMassKg(fromMassDisplay(value))}
            unit={massUnit}
            min={unitSystem === 'imperial' ? 1500 : 700}
            max={unitSystem === 'imperial' ? 4000 : 2000}
          />
          <SliderField
            label="CG height"
            value={toLengthDisplay(cgHeightMm)}
            onChange={(value) => setCgHeightMm(fromLengthDisplay(value))}
            unit={lengthUnit}
            min={unitSystem === 'imperial' ? 10 : 250}
            max={unitSystem === 'imperial' ? 30 : 750}
          />
          <NumberField
            label="Static front weight"
            value={staticWeightFrontPct}
            onChange={setStaticWeightFrontPct}
            unit="%"
            min={40}
            max={60}
            step={0.5}
          />
          <NumberField
            label="Lateral accel target"
            value={lateralAccelG}
            onChange={setLateralAccelG}
            unit="g"
            min={0.5}
            max={2}
            step={0.05}
          />
        </div>
      }
      outputs={
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Total transfer</CardTitle>
            </CardHeader>
            <CardValue>{formatForce(output.totalTransferN, unitSystem)}</CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Front axle transfer</CardTitle>
            </CardHeader>
            <CardValue>{formatForce(output.frontTransferN, unitSystem)}</CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Rear axle transfer</CardTitle>
            </CardHeader>
            <CardValue>{formatForce(output.rearTransferN, unitSystem)}</CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Per corner delta</CardTitle>
            </CardHeader>
            <CardValue>
              Front {formatForce(output.frontPerWheelN, unitSystem)} • Rear{' '}
              {formatForce(output.rearPerWheelN, unitSystem)}
            </CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Ride height sensitivity</CardTitle>
            </CardHeader>
            <CardValue>
              {formatForce(output.sensitivityNPer10mm, unitSystem)} {sensitivityLabel}
            </CardValue>
          </Card>
        </div>
      }
      assumptions={
        <ul className="list-disc space-y-2 pl-4">
          <li>Quasi-static lateral load transfer only.</li>
          <li>Track widths averaged between axles.</li>
          <li>Load transfer split by static weight distribution.</li>
          <li>No roll stiffness distribution or aero effects.</li>
        </ul>
      }
      equations={
        <div className="space-y-2 font-mono text-xs">
          <div>ΔW = (m · a_y · h_cg) / t_avg</div>
          <div>Front share = ΔW · (W_f / W_total)</div>
          <div>Sensitivity = (m · a_y · 0.01 m) / t_avg</div>
          <div>t_avg = (t_f + t_r) / 2</div>
          <div>
            Track avg: {formatNumber(output.trackAverageMm, 0)} mm
          </div>
        </div>
      }
    />
  )
}
