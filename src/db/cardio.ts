import { includesCardio, type CardioRecord, type CardioResult } from '../cardio'
import { cardioRecords, db, sessions } from './database'
import { dayTables, readDay } from './workoutSessions'

const tables = [...dayTables, cardioRecords]

async function sessionFor(date: string, exerciseId: string) {
  const { workout, completedIds, stopwatch } = await readDay(date)
  if (workout.isRest || !includesCardio(workout, exerciseId)) {
    throw new Error('El ejercicio ya no está disponible en esta fecha.')
  }
  const now = new Date().toISOString()
  const current = await sessions.get(date)
  return {
    date, workoutSnapshot: workout, workoutId: workout.id, completedIds, stopwatch,
    alternative: current?.alternative, otherWorkouts: current?.otherWorkouts,
    createdAt: current?.createdAt ?? now, updatedAt: now,
  }
}

// Fijar la rutina antes de salir al exterior. El servicio solo necesita la fecha y el identificador.
export function pinCardioSession(date: string, exerciseId: string) {
  return db.transaction('rw', tables, async () => {
    const session = await sessionFor(date, exerciseId)
    await sessions.put(session)
  })
}

export function saveCardio(result: CardioResult, source: CardioRecord['source'], editing?: CardioRecord) {
  return db.transaction('rw', tables, async () => {
    const { id, date, exerciseId, activityType, distanceMeters, durationMs, startedAt, finishedAt } = result
    if (!Number.isFinite(distanceMeters) || distanceMeters <= 0 || !Number.isSafeInteger(durationMs) || durationMs <= 0) {
      throw new Error('Revisa la distancia y la duración.')
    }
    const existing = await cardioRecords.get(id)
    if (existing && (existing.date !== date || existing.exerciseId !== exerciseId)) throw new Error('Recorrido incorrecto.')
    // Si la app se cerró entre la transacción y el acuse nativo, no repetir ni sobrescribir una corrección.
    if (!editing && existing) return
    if (editing && (!existing || editing.id !== id || editing.updatedAt !== existing.updatedAt)) {
      throw new Error('El recorrido ha cambiado. Vuelve a abrirlo.')
    }
    const session = await sessionFor(date, exerciseId)
    const now = session.updatedAt
    await cardioRecords.put({
      id, date, exerciseId, activityType, distanceMeters, durationMs, startedAt, finishedAt,
      source, createdAt: existing?.createdAt ?? now, updatedAt: now,
    })
    if (!session.completedIds.includes(exerciseId)) session.completedIds.push(exerciseId)
    await sessions.put(session)
  })
}

export async function readCardioHistory(activity: CardioRecord['activityType'], start: string, today: string) {
  const records = await cardioRecords.where('[activityType+date]')
    .between([activity, start], [activity, today], true, true).toArray()
  // Cada fila es un recorrido. Corregirlo no debe alterar el orden dentro del día.
  return records.sort((a, b) => b.date.localeCompare(a.date) ||
    (b.startedAt ?? Date.parse(b.createdAt)) - (a.startedAt ?? Date.parse(a.createdAt)))
}
