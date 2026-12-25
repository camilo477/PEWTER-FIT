import Dexie from 'dexie'
import type { VideoAsset, VideoAssociation, VideoTarget } from '../types/video'
import type { Workout, WorkoutSession, WorkoutTemplateVersion } from '../types/workout'

export const db = new Dexie('PewterFitDB')

db.version(1).stores({ sessions: 'date' })
db.version(2).stores({
  videoAssociations: 'target, assetId',
  videoAssets: 'id',
})
db.version(3).stores({ templateVersions: '[weekday+effectiveFrom]' })

export const sessions = db.table<WorkoutSession, string>('sessions')
export const templateVersions = db.table<WorkoutTemplateVersion, [Workout['weekday'], string]>('templateVersions')
export const videoAssociations = db.table<VideoAssociation, VideoTarget>('videoAssociations')
export const videoAssets = db.table<VideoAsset, string>('videoAssets')
