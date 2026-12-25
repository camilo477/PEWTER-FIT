import { modeLabels, usesWeight } from './performance'
import type { ExercisePerformance, WeightMode, WeightUnit } from './types/performance'

interface ConfirmedSet {
  number: number
  amount: number
  weight?: number
}

export interface StrengthSession {
  date: string
  unit: WeightUnit
  sets: ConfirmedSet[]
  best: ConfirmedSet
  value: number
}

export interface StrengthTrend {
  id: string
  label: string
  mode: WeightMode
  unit: WeightUnit | 'reps' | 's'
  sessions: StrengthSession[]
}

function confirmedSets(record: ExercisePerformance) {
  const sets: ConfirmedSet[] = []
  record.sets.forEach(({ completed, amount, weight }, index) => {
    if (!completed || amount === undefined || !Number.isFinite(amount) || amount <= 0) return
    const hasWeight = usesWeight(record) && weight != null && Number.isFinite(weight) && weight >= 0
    sets.push({ number: index + 1, amount, weight: hasWeight ? weight : undefined })
  })
  return sets
}

function representativeSet(sets: ConfirmedSet[], record: ExercisePerformance) {
  const weighted = record.kind === 'reps' ? sets.filter((set) => set.weight !== undefined) : []
  if (!weighted.length) {
    return { best: sets.reduce((a, b) => b.amount > a.amount ? b : a), metric: record.kind }
  }
  const best = weighted.reduce((a, b) => {
    if (a.weight === b.weight) return b.amount > a.amount ? b : a
    const preferB = record.mode === 'assisted' ? b.weight! < a.weight! : b.weight! > a.weight!
    return preferB ? b : a
  })
  return { best, metric: 'weight' as const }
}

function convertWeight(value: number, from: WeightUnit, to: WeightUnit) {
  if (from === to) return value
  return from === 'lb' ? value * 0.45359237 : value / 0.45359237
}

// Los registros llegan del más reciente al más antiguo. La gráfica usa la unidad
// de la última sesión comparable y el detalle conserva cada valor original.
export function strengthTrends(records: ExercisePerformance[]) {
  const trends = new Map<string, StrengthTrend>()
  for (const record of records) {
    const sets = confirmedSets(record)
    if (!sets.length) continue
    const { best, metric } = representativeSet(sets, record)
    const { date, mode, per, unit } = record
    const id = [mode, per, metric].join(':')
    let trend = trends.get(id)
    if (!trend) {
      const load = mode === 'assisted' ? 'Peso de asistencia' : modeLabels[mode]
      const measure = metric === 'seconds' ? 'Segundos' : metric === 'reps' && usesWeight(record) ? 'Solo repeticiones' : ''
      const side = per === 'side' ? 'Por lado' : per === 'leg' ? 'Por pierna' : ''
      trend = {
        id, mode, label: [load, measure, side].filter(Boolean).join(' · '),
        unit: metric === 'seconds' ? 's' : metric === 'reps' ? 'reps' : unit,
        sessions: [],
      }
      trends.set(id, trend)
    }
    const value = trend.unit === 'kg' || trend.unit === 'lb'
      ? convertWeight(best.weight!, unit, trend.unit) : best.amount
    trend.sessions.push({ date, unit, sets, best, value })
  }
  return [...trends.values()]
}

const recorded = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 20 })
export const axisValue = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })
export const signedChange = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })

export function setText(trend: StrengthTrend, session: StrengthSession, set = session.best, full = false) {
  const perDumbbell = full && trend.mode === 'dumbbell' ? ' por mancuerna' : ''
  const load = set.weight === undefined ? '' : `${recorded.format(set.weight)} ${session.unit}${perDumbbell} × `
  const amount = recorded.format(set.amount)
  if (trend.unit === 's') return `${load}${amount} s`
  const reps = full ? (set.amount === 1 ? ' repetición' : ' repeticiones') : load ? '' : ' reps'
  return `${load}${amount}${reps}`
}
