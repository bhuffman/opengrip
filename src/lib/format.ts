export function formatNumber(value: number, decimals = 2) {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatForce(valueN: number, unitSystem: 'metric' | 'imperial' = 'metric') {
  if (unitSystem === 'imperial') {
    const lbf = valueN / 4.44822
    return `${formatNumber(lbf, 0)} lbf`
  }
  if (Math.abs(valueN) >= 1000) {
    return `${formatNumber(valueN / 1000, 2)} kN`
  }
  return `${formatNumber(valueN, 0)} N`
}

export function formatSpeed(valueKph: number, unitSystem: 'metric' | 'imperial' = 'metric') {
  if (unitSystem === 'imperial') {
    return `${formatNumber(valueKph / 1.60934, 1)} mph`
  }
  return `${formatNumber(valueKph, 1)} km/h`
}

export function formatTime(valueSeconds: number) {
  if (!Number.isFinite(valueSeconds)) return '—'
  return `${formatNumber(valueSeconds, 2)} s`
}

export function formatTorque(valueNm: number, unitSystem: 'metric' | 'imperial' = 'metric') {
  if (unitSystem === 'imperial') {
    return `${formatNumber(valueNm * 0.737562, 0)} lb-ft`
  }
  return `${formatNumber(valueNm, 0)} Nm`
}

export function formatDateIso(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toISOString().slice(0, 10)
}

export function formatDateTimeIso(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toISOString().replace('T', ' ').slice(0, 19)
}
