import type { Exercise } from './types/workout'

const numberFormat = new Intl.NumberFormat('es-ES', { maximumSignificantDigits: 16 })

function quantity(min: number, max: number | undefined, singular: string, plural: string) {
  const value = numberFormat.format(min)
  if (max !== undefined && max !== min) {
    return `${value}–${numberFormat.format(max)} ${plural}`
  }
  return `${value} ${min === 1 ? singular : plural}`
}

export function exerciseDetails(exercise: Exercise) {
  if ('checkOnly' in exercise) return ''
  if ('distanceKm' in exercise) {
    return `${numberFormat.format(exercise.distanceKm)} km`
  }
  if ('minutes' in exercise) {
    return quantity(exercise.minutes, exercise.maxMinutes, 'minuto', 'minutos')
  }

  const target = 'seconds' in exercise
    ? quantity(exercise.seconds, exercise.maxSeconds, 'segundo', 'segundos')
    : quantity(exercise.minReps, exercise.maxReps, 'repetición', 'repeticiones')
  const per = exercise.per === 'side' ? ' por lado' : exercise.per === 'leg' ? ' por pierna' : ''
  return `${exercise.sets} ${exercise.sets === 1 ? 'serie' : 'series'} × ${target}${per}`
}

// Solo las sesiones anteriores a la fase 03B guardan marcas por estiramiento.
export function checkIds(exercise: Exercise) {
  if (exercise.rounds?.length) {
    return exercise.rounds.flatMap((round) => round.stretches.map((stretch) => stretch.id))
  }
  return [exercise.id]
}
