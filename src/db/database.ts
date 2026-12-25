import Dexie from 'dexie'
import type { ExercisePerformance, WeightSettings } from '../types/performance'
import type { VideoAsset, VideoAssociation, VideoTarget } from '../types/video'
import type { Workout, WorkoutSession, WorkoutTemplateVersion } from '../types/workout'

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

export const sessions = db.table<WorkoutSession, string>('sessions')
export const performances = db.table<ExercisePerformance, [string, string]>('performances')
export const weightPreferences = db.table<WeightSettings & { exerciseId: string }, string>('weightPreferences')
export const templateVersions = db.table<WorkoutTemplateVersion, [Workout['weekday'], string]>('templateVersions')
export const videoAssociations = db.table<VideoAssociation, VideoTarget>('videoAssociations')
export const videoAssets = db.table<VideoAsset, string>('videoAssets')
