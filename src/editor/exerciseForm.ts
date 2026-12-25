import type { Category, Exercise, Measurement, Per } from '../types/workout'

export const categoryNames: Record<Category, string> = {
  warmup: 'Calentamiento',
  cardio: 'Cardio',
  strength: 'Fuerza',
  stability: 'Fuerza y estabilidad',
  return: 'Regreso',
  flexibility: 'Flexibilidad',
}

export const categories = Object.keys(categoryNames) as Category[]

export const kinds = {
  reps: 'Repeticiones',
  time: 'Tiempo por serie',
  duration: 'Duración total',
  distance: 'Distancia',
  check: 'Check simple',
}

export type Kind = keyof typeof kinds

interface ExerciseFields {
  name: string
  category: Category
  kind: Kind
  sets: string
  min: string
  max: string
  per: Per | ''
}

const decimal = new Intl.NumberFormat('es-ES', { useGrouping: false, maximumSignificantDigits: 17 })

export function fieldsFor(category: Category, exercise?: Exercise): ExerciseFields {
  const fields: ExerciseFields = {
    name: exercise?.name ?? '',
    category,
    kind: 'reps',
    sets: '',
    min: '',
    max: '',
    per: '',
  }
  if (!exercise) {
    if (category === 'warmup' || category === 'flexibility') fields.kind = 'duration'
    if (category === 'cardio' || category === 'return') fields.kind = 'distance'
    return fields
  }

  if ('sets' in exercise) {
    fields.sets = String(exercise.sets)
    fields.per = exercise.per ?? ''
  }
  if ('minReps' in exercise) {
    fields.min = String(exercise.minReps)
    if (exercise.maxReps !== exercise.minReps) fields.max = String(exercise.maxReps)
  } else if ('seconds' in exercise) {
    fields.kind = 'time'
    fields.min = decimal.format(exercise.seconds)
    if (exercise.maxSeconds !== undefined) fields.max = decimal.format(exercise.maxSeconds)
  } else if ('minutes' in exercise) {
    fields.kind = 'duration'
    fields.min = decimal.format(exercise.minutes)
    if (exercise.maxMinutes !== undefined) fields.max = decimal.format(exercise.maxMinutes)
  } else if ('distanceKm' in exercise) {
    fields.kind = 'distance'
    fields.min = decimal.format(exercise.distanceKm)
  } else {
    fields.kind = 'check'
  }
  return fields
}

function parseNumber(text: string) {
  const value = text.trim().replace(',', '.')
  return /^(?:\d+|\d*\.\d+)$/.test(value) ? Number(value) : NaN
}

export function validateFields(fields: ExerciseFields) {
  const errors: Partial<Record<keyof ExerciseFields, string>> = {}
  if (!fields.name.trim()) errors.name = 'Escribe un nombre.'
  if (fields.kind === 'check') return errors

  function validateNumber(key: 'sets' | 'min' | 'max', integer: boolean) {
    const value = parseNumber(fields[key])
    if (integer && (!Number.isSafeInteger(value) || value <= 0)) {
      errors[key] = 'Usa un entero positivo.'
    } else if (!Number.isFinite(value) || value <= 0) {
      errors[key] = 'Usa un número positivo.'
    }
    return value
  }

  const reps = fields.kind === 'reps'
  if (reps || fields.kind === 'time') validateNumber('sets', true)
  const min = validateNumber('min', reps)
  if (fields.kind !== 'distance' && fields.max.trim()) {
    const max = validateNumber('max', reps)
    if (!errors.min && !errors.max && max < min) errors.max = 'Debe ser igual o mayor al mínimo.'
  }
  return errors
}

function measurement(fields: ExerciseFields): Measurement {
  const min = parseNumber(fields.min)
  const max = fields.max.trim() ? parseNumber(fields.max) : undefined
  const sets = parseNumber(fields.sets)
  const per = fields.per || undefined
  switch (fields.kind) {
    case 'reps': return { sets, minReps: min, maxReps: max ?? min, per }
    case 'time': return { sets, seconds: min, maxSeconds: max, per }
    case 'duration': return { minutes: min, maxMinutes: max }
    case 'distance': return { distanceKm: min }
    case 'check': return { checkOnly: true }
  }
}

export function buildExercise(fields: ExerciseFields, original?: Exercise): Exercise {
  return {
    id: original?.id ?? crypto.randomUUID(),
    name: fields.name.trim(),
    category: fields.category,
    order: original?.order ?? 1,
    ...(original?.rounds && { rounds: original.rounds }),
    ...measurement(fields),
  }
}
