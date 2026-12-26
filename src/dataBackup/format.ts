import type { CardioRecord } from '../cardio'
import type { BodyMeasurement } from '../db/body'
import type { FlexibilityMeasurement } from '../db/flexibility'
import type { ExercisePerformance, WeightSettings } from '../types/performance'
import type { TimerPreferences } from '../types/timer'
import type { VideoAssociation } from '../types/video'
import type { WorkoutMode, WorkoutSession, WorkoutTemplateVersion } from '../types/workout'

export const appId = 'lat.camiska.pewterfit'
export const formatVersion = 1
export const schemaVersion = 10

export class BackupError extends Error {}

// Las tres tablas con clave externa no se pueden reconstruir solo con toArray().
type Entry<K, V> = { key: K; value: V }

export interface BackupData {
  sessions: WorkoutSession[]
  templateVersions: WorkoutTemplateVersion[]
  modeTemplates: (WorkoutTemplateVersion & { mode: WorkoutMode })[]
  performances: ExercisePerformance[]
  weightPreferences: (WeightSettings & { exerciseId: string })[]
  timerPreferences: Entry<'global', TimerPreferences>[]
  exerciseRests: Entry<string, number>[]
  cardioRecords: CardioRecord[]
  flexibilityMeasurements: FlexibilityMeasurement[]
  bodyMeasurements: BodyMeasurement[]
  bodySettings: Entry<'heightCm', number>[]
  videoAssociations: VideoAssociation[]
}

export interface Backup {
  appId: string
  formatVersion: number
  schemaVersion: number
  exportedAt: string
  data: BackupData
}

// Detecta cambios accidentales, incluso cuando el archivo sigue siendo JSON válido.
export async function checksum(backup: Backup) {
  const bytes = new TextEncoder().encode(JSON.stringify(backup))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
