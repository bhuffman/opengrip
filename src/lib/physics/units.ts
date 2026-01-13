export const G = 9.80665

export function mmToM(mm: number) {
  return mm / 1000
}

export function mToMm(m: number) {
  return m * 1000
}

export function kgToN(kg: number) {
  return kg * G
}

export function gToMs2(g: number) {
  return g * G
}

export function kWToW(kW: number) {
  return kW * 1000
}

export function wToKW(watt: number) {
  return watt / 1000
}

export function hpToKW(hp: number) {
  return hp * 0.7457
}

export function kWToHp(kW: number) {
  return kW / 0.7457
}

export function mmToIn(mm: number) {
  return mm / 25.4
}

export function inToMm(inches: number) {
  return inches * 25.4
}

export function kgToLb(kg: number) {
  return kg * 2.20462
}

export function lbToKg(lb: number) {
  return lb / 2.20462
}

export function kphToMph(kph: number) {
  return kph / 1.60934
}

export function mphToKph(mph: number) {
  return mph * 1.60934
}
