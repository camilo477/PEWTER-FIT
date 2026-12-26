import { includesCardio } from '../cardio'
import { defaultMode, workoutModes } from '../data/workoutModes'
import { categories } from '../editor/exerciseForm'
import { checkIds } from '../exercises'
import { dateId, localDate } from '../localDate'
import { canTrack, compatible, modeLabels } from '../performance'
import type { WeightSettings } from '../types/performance'
import type { Exercise, Workout } from '../types/workout'
import { appId, BackupError, checksum, formatVersion, schemaVersion, type Backup, type BackupData } from './format'

function check(condition: unknown): asserts condition {
  if (!condition) throw new BackupError('La copia está dañada o contiene datos inválidos.')
}

function fields(value: unknown, allowed: string) {
  check(value && typeof value === 'object' && !Array.isArray(value))
  const keys = allowed.split(' ')
  check(Object.keys(value).every((key) => keys.includes(key)))
}

function unique<T>(rows: T[], key: (row: T) => string) {
  check(Array.isArray(rows))
  check(new Set(rows.map(key)).size === rows.length)
}

function text(value: string) {
  return typeof value === 'string' && value.trim().length > 0
}

function id(value: string) {
  return text(value) && /^[a-zA-Z0-9_-]+$/.test(value) && !Object.hasOwn(Object.prototype, value)
}

function date(value: string) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dateId(localDate(value)) === value
}

function timestamp(value: string) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value
}

function positive(value: number) {
  return Number.isFinite(value) && value > 0
}

function integer(value: number) {
  return Number.isSafeInteger(value) && value > 0
}

function validExercise(item: Exercise) {
  check(id(item.id) && text(item.name))
  const base = 'id name category order rounds'
  if ('sets' in item) {
    // La vista de registro materializa una fila por serie planificada.
    check(integer(item.sets) && item.sets <= 10000)
    check(item.per === undefined || item.per === 'side' || item.per === 'leg')
    if ('seconds' in item) {
      fields(item, base + ' sets per seconds maxSeconds')
      check(positive(item.seconds) && (item.maxSeconds === undefined ||
        (positive(item.maxSeconds) && item.maxSeconds >= item.seconds)))
    } else {
      fields(item, base + ' sets per minReps maxReps')
      check(integer(item.minReps) && integer(item.maxReps) && item.minReps <= item.maxReps)
    }
  } else if ('minutes' in item) {
    fields(item, base + ' minutes maxMinutes')
    check(positive(item.minutes) && (item.maxMinutes === undefined ||
      (positive(item.maxMinutes) && item.maxMinutes >= item.minutes)))
  } else if ('distanceKm' in item) {
    fields(item, base + ' distanceKm')
    check(positive(item.distanceKm))
  } else {
    fields(item, base + ' checkOnly')
    check(item.checkOnly === true)
  }

  // Las sesiones anteriores a 03B pueden conservar rondas y marcas por estiramiento.
  if (item.rounds !== undefined) {
    unique(item.rounds, (round) => round.id)
    for (const round of item.rounds) {
      fields(round, 'id name stretches')
      check(id(round.id) && text(round.name) && Array.isArray(round.stretches) && round.stretches.length)
      round.stretches.forEach((stretch, index) => {
        fields(stretch, 'id name category order minutes')
        check(id(stretch.id) && text(stretch.name) && stretch.order === index + 1 &&
          stretch.category === 'flexibility' && positive(stretch.minutes))
      })
    }
  }
}

function validWorkout(workout: Workout, day: string) {
  fields(workout, 'id weekday name location description groups isRest')
  check(id(workout.id) && text(workout.name) && workout.weekday === localDate(day).getDay())
  check((workout.location === null || typeof workout.location === 'string') && typeof workout.description === 'string')
  unique(workout.groups, (group) => group.id)
  check(workout.isRest === (workout.groups.length === 0))
  for (const group of workout.groups) {
    fields(group, 'id name exercises')
    check(categories.includes(group.id) && text(group.name) && Array.isArray(group.exercises) && group.exercises.length)
    group.exercises.forEach((exercise, index) => {
      check(exercise.category === group.id && exercise.order === index + 1)
      validExercise(exercise)
    })
  }
  const items = workout.groups.flatMap((group) => group.exercises)
  unique(items, (item) => item.id)
  const checks = items.flatMap(checkIds)
  unique(checks, (key) => key)
  return new Set(checks)
}

function validLoad(settings: WeightSettings) {
  check(typeof settings.mode === 'string' && Object.hasOwn(modeLabels, settings.mode))
  check(settings.unit === 'kg' || settings.unit === 'lb')
}

function validWorkouts(data: BackupData) {
  unique(data.templateVersions, (item) => item.effectiveFrom)
  for (const version of data.templateVersions) {
    fields(version, 'weekday effectiveFrom workout createdAt updatedAt')
    check(timestamp(version.createdAt) && timestamp(version.updatedAt) && date(version.effectiveFrom))
    validWorkout(version.workout, version.effectiveFrom)
    check(version.weekday === version.workout.weekday)
  }
  unique(data.modeTemplates, (item) => item.mode + ':' + item.effectiveFrom)
  for (const version of data.modeTemplates) {
    fields(version, 'weekday mode effectiveFrom workout createdAt updatedAt')
    check(timestamp(version.createdAt) && timestamp(version.updatedAt) && date(version.effectiveFrom))
    validWorkout(version.workout, version.effectiveFrom)
    const { weekday, mode } = version
    check(weekday === version.workout.weekday && weekday >= 1 && weekday <= 5 && !version.workout.isRest)
    check(typeof mode === 'string' && Object.hasOwn(workoutModes, mode) && mode !== defaultMode(weekday))
  }

  unique(data.sessions, (session) => session.date)
  const snapshots = new Map<string, Workout>()
  for (const session of data.sessions) {
    fields(session, 'date workoutId workoutSnapshot alternative otherWorkouts completedIds stopwatch followsTemplate createdAt updatedAt')
    check(date(session.date) && timestamp(session.createdAt) && timestamp(session.updatedAt))
    const checks = validWorkout(session.workoutSnapshot, session.date)
    check(session.workoutId === session.workoutSnapshot.id)
    const { alternative, otherWorkouts, workoutSnapshot } = session
    if (alternative !== undefined || otherWorkouts !== undefined) {
      const { weekday } = workoutSnapshot
      check(weekday >= 1 && weekday <= 5 && !workoutSnapshot.isRest)
      const usual = defaultMode(weekday)
      if (alternative !== undefined) {
        check(typeof alternative === 'string' && Object.hasOwn(workoutModes, alternative) &&
          alternative !== usual && !session.followsTemplate)
      }
      check(otherWorkouts)
      fields(otherWorkouts, Object.keys(workoutModes).join(' '))
      for (const [mode, copy] of Object.entries(otherWorkouts)) {
        check(mode !== (alternative ?? usual))
        validWorkout(copy, session.date)
        check(!copy.isRest)
      }
    }
    unique(session.completedIds, (key) => key)
    check(session.completedIds.every((key) => checks.has(key)))
    const watch = session.stopwatch
    if (watch !== undefined) {
      fields(watch, 'status startedAt finishedAt elapsedMs')
      check(!session.workoutSnapshot.isRest && watch.status === 'finished' && integer(watch.startedAt) &&
        integer(watch.finishedAt) && Number.isSafeInteger(watch.elapsedMs) && watch.elapsedMs >= 0)
    }
    if (session.followsTemplate === undefined) snapshots.set(session.date, session.workoutSnapshot)
    else check(session.followsTemplate === true && !watch && !session.completedIds.length)
  }

  unique(data.performances, (record) => record.date + ':' + record.exerciseId)
  for (const record of data.performances) {
    fields(record, 'date exerciseId updatedAt kind per mode unit sets')
    check(date(record.date) && id(record.exerciseId) && timestamp(record.updatedAt))
    const workout = snapshots.get(record.date)
    const exercise = workout?.groups.flatMap((group) => group.exercises).find((item) => item.id === record.exerciseId)
    check(exercise && canTrack(exercise) && compatible(record, exercise))
    validLoad(record)
    unique(record.sets, (set) => set.id)
    check(record.sets.length >= exercise.sets)
    record.sets.forEach((set, i) => {
      fields(set, 'id additional completed weight amount')
      check(id(set.id) && typeof set.completed === 'boolean' && set.additional === (i >= exercise.sets))
      check(set.weight == null || (Number.isFinite(set.weight) && set.weight >= 0))
      if (set.completed || set.amount !== undefined) {
        check(set.amount !== undefined && (record.kind === 'reps' ? integer(set.amount) : positive(set.amount)))
      }
    })
  }

  unique(data.cardioRecords, (record) => record.id)
  for (const record of data.cardioRecords) {
    fields(record, 'id date exerciseId activityType distanceMeters durationMs startedAt finishedAt source createdAt updatedAt')
    check(id(record.id) && date(record.date) && timestamp(record.createdAt) && timestamp(record.updatedAt))
    const workout = snapshots.get(record.date)
    check(workout && includesCardio(workout, record.exerciseId))
    check((record.source === 'manual' || record.source === 'gps') &&
      (record.activityType === 'walking' || record.activityType === 'running'))
    check(positive(record.distanceMeters) && integer(record.durationMs))
    check(record.startedAt === undefined || integer(record.startedAt))
    check(record.finishedAt === undefined || integer(record.finishedAt))
  }
}

function validPreferences(data: BackupData) {
  unique(data.weightPreferences, (item) => item.exerciseId)
  for (const item of data.weightPreferences) {
    fields(item, 'exerciseId mode unit')
    check(id(item.exerciseId))
    validLoad(item)
  }
  unique(data.timerPreferences, (item) => item.key)
  for (const entry of data.timerPreferences) {
    fields(entry, 'key value')
    fields(entry.value, 'automatic vibration sound')
    check(entry.key === 'global' && typeof entry.value.automatic === 'boolean' &&
      typeof entry.value.sound === 'boolean' && typeof entry.value.vibration === 'boolean')
  }
  unique(data.exerciseRests, (item) => item.key)
  for (const entry of data.exerciseRests) {
    fields(entry, 'key value')
    check(id(entry.key) && Number.isSafeInteger(entry.value) && entry.value >= 0)
  }
}

function validMeasurements(data: BackupData) {
  unique(data.flexibilityMeasurements, (item) => item.date)
  for (const item of data.flexibilityMeasurements) {
    fields(item, 'date distanceCm')
    check(date(item.date) && Number.isFinite(item.distanceCm) && item.distanceCm >= 0)
  }
  unique(data.bodyMeasurements, (item) => item.date)
  for (const item of data.bodyMeasurements) {
    fields(item, 'date weightKg waistCm')
    check(date(item.date) && (item.weightKg !== undefined || item.waistCm !== undefined))
    check(item.weightKg === undefined || positive(item.weightKg))
    check(item.waistCm === undefined || positive(item.waistCm))
  }
  unique(data.bodySettings, (item) => item.key)
  for (const entry of data.bodySettings) {
    fields(entry, 'key value')
    check(entry.key === 'heightCm' && positive(entry.value))
  }
}

function validVideos(data: BackupData) {
  // Los vídeos y las preferencias pueden sobrevivir a un ejercicio retirado del plan.
  unique(data.videoAssociations, (link) => link.target)
  for (const link of data.videoAssociations) {
    check(text(link.target) && /^(exercise|workout):[\w-]+$/.test(link.target))
    if (link.type === 'youtube') {
      fields(link, 'target type youtubeId portrait')
      check(text(link.youtubeId) && /^[\w-]{11}$/.test(link.youtubeId) && typeof link.portrait === 'boolean')
    } else {
      fields(link, 'target type assetId file')
      check(link.type === 'local' && text(link.assetId) && /^[0-9a-f]{64}$/.test(link.assetId))
      const file = link.file
      fields(file, 'fileName size mimeType')
      check(file && text(file.fileName) && integer(file.size) && text(file.mimeType) && file.mimeType.startsWith('video/'))
    }
  }
}

export function validateData(data: BackupData) {
  fields(data, 'sessions templateVersions modeTemplates performances weightPreferences timerPreferences exerciseRests ' +
    'cardioRecords flexibilityMeasurements bodyMeasurements bodySettings videoAssociations')
  validWorkouts(data)
  validPreferences(data)
  validMeasurements(data)
  validVideos(data)
}

export async function parseBackup(text: string): Promise<Backup> {
  try {
    const parsed = JSON.parse(text)
    fields(parsed, 'appId formatVersion schemaVersion exportedAt data checksum')
    const { checksum: expected, ...backup } = parsed
    if (backup.appId !== appId) throw new BackupError('Elige una copia de datos de Pewter Fit.')
    if (backup.formatVersion !== formatVersion || ![9, schemaVersion].includes(backup.schemaVersion)) {
      throw new BackupError('Esta versión de la copia no es compatible con la aplicación.')
    }
    check(timestamp(backup.exportedAt))
    check(typeof expected === 'string' && expected === await checksum(backup))
    // Validar la huella del archivo original antes de adaptar una copia de 1.0.0.
    if (backup.schemaVersion === 9) {
      check(backup.data.modeTemplates === undefined)
      backup.data.modeTemplates = []
    }
    validateData(backup.data)
    return backup
  } catch (error) {
    if (error instanceof BackupError) throw error
    throw new BackupError('No se pudo leer la copia. Comprueba que el archivo esté completo.')
  }
}
