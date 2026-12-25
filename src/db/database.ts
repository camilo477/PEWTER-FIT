import Dexie from 'dexie'
import type { VideoAsset, VideoAssociation, VideoTarget } from '../types/video'
import type { WorkoutSession } from '../types/workout'

export const db = new Dexie('PewterFitDB')

db.version(1).stores({ sessions: 'date' })
db.version(2).stores({
  videoAssociations: 'target, assetId',
  videoAssets: 'id',
})

export const sessions = db.table<WorkoutSession, string>('sessions')
export const videoAssociations = db.table<VideoAssociation, VideoTarget>('videoAssociations')
export const videoAssets = db.table<VideoAsset, string>('videoAssets')
