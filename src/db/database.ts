import Dexie from 'dexie'
import type { BodyMeasurement } from './body'
import type { FlexibilityMeasurement } from './flexibility'
import type { CardioRecord } from '../cardio'
import type { ExercisePerformance, WeightSettings } from '../types/performance'
import type { Timer, TimerPreferences } from '../types/timer'
import type { VideoAsset, VideoAssociation, VideoTarget } from '../types/video'
import type { Workout, WorkoutMode, WorkoutSession, WorkoutTemplateVersion } from '../types/workout'

export const db = new Dexie('PewterFitDB')

db.version(1).stores({ sessions: 'date' })
db.version(2).stores({
  videoAssociations: 'target, assetId',
  videoAssets: 'id',
})
db.version(3).stores({ templateVersions: '[weekday+effectiveFrom]' })
db.version(4).stores({
  performances: '[date+exerciseId], [exerciseId+date], date',
  weightPreferences: 'exerciseId',
})
db.version(5).stores({
  timerPreferences: '',
  exerciseRests: '',
  timers: '',
})
db.version(6).stores({ sessions: 'date, stopwatch.status' })
db.version(7).stores({ cardioRecords: 'id, date, [exerciseId+date], [activityType+date]' })
db.version(8).stores({ flexibilityMeasurements: 'date' })
db.version(9).stores({ bodyMeasurements: 'date', bodySettings: '' })
// La plantilla semanal y las copias históricas no se reescriben.
db.version(10).stores({ modeTemplates: '[weekday+mode+effectiveFrom]' })

export const bodyMeasurements = db.table<BodyMeasurement, string>('bodyMeasurements')
export const bodySettings = db.table<number, 'heightCm'>('bodySettings')
export const flexibilityMeasurements = db.table<FlexibilityMeasurement, string>('flexibilityMeasurements')
export const cardioRecords = db.table<CardioRecord, string>('cardioRecords')
export const timerPreferences = db.table<TimerPreferences, 'global'>('timerPreferences')
export const exerciseRests = db.table<number, string>('exerciseRests')
export const timers = db.table<Timer, 'active'>('timers')
export const sessions = db.table<WorkoutSession, string>('sessions')
export const performances = db.table<ExercisePerformance, [string, string]>('performances')
export const weightPreferences = db.table<WeightSettings & { exerciseId: string }, string>('weightPreferences')
export const templateVersions = db.table<WorkoutTemplateVersion, [Workout['weekday'], string]>('templateVersions')
export const modeTemplates = db.table<WorkoutTemplateVersion & { mode: WorkoutMode },
  [Workout['weekday'], WorkoutMode, string]>('modeTemplates')
export const videoAssociations = db.table<VideoAssociation, VideoTarget>('videoAssociations')
export const videoAssets = db.table<VideoAsset, string>('videoAssets')
