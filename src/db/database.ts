import Dexie from 'dexie'
import type { WorkoutSession } from '../types/workout'

export const db = new Dexie('PewterFitDB')

db.version(1).stores({ sessions: 'date' })

export const sessions = db.table<WorkoutSession, string>('sessions')
