import type { Table } from 'dexie'
import {
  bodyMeasurements, bodySettings, cardioRecords, db, exerciseRests, flexibilityMeasurements,
  modeTemplates, performances, sessions, templateVersions, timerPreferences, timers, videoAssets,
  videoAssociations, weightPreferences,
} from '../db/database'
import { nativeCardio } from '../nativeCardio'
import { appId, BackupError, checksum, formatVersion, schemaVersion, type BackupData } from './format'
import { parseBackup, validateData } from './validate'

const replaced = [
  sessions, templateVersions, modeTemplates, performances, weightPreferences, timerPreferences, exerciseRests,
  cardioRecords, flexibilityMeasurements, bodyMeasurements, bodySettings, videoAssociations,
]
const tables = [...replaced, videoAssets, timers]

async function entries<T, K extends string>(table: Table<T, K>) {
  const rows: { key: K; value: T }[] = []
  await table.each((value, cursor) => { rows.push({ key: cursor.primaryKey as K, value }) })
  return rows
}

async function readLinks() {
  const links = await videoAssociations.toArray()
  const files = new Map<string, { fileName: string; mimeType: string; size: number }>()
  for (const link of links) {
    if (link.type !== 'local') continue
    if (!files.has(link.assetId)) {
      // Leer solo los metadatos, sin decodificar ni serializar el contenido del Blob.
      const asset = await videoAssets.get(link.assetId)
      if (asset) files.set(link.assetId, {
        fileName: asset.fileName, mimeType: asset.blob.type, size: asset.blob.size,
      })
    }
    // Si la copia ya viajó a otro dispositivo, conservar la referencia original.
    link.file = files.get(link.assetId) ?? link.file
  }
  return links
}

async function readData(): Promise<BackupData> {
  const days = await sessions.toArray()
  for (const day of days) {
    if (day.stopwatch?.status !== 'finished') delete day.stopwatch
  }
  return {
    sessions: days,
    templateVersions: await templateVersions.toArray(),
    modeTemplates: await modeTemplates.toArray(),
    performances: await performances.toArray(),
    weightPreferences: await weightPreferences.toArray(),
    timerPreferences: await entries(timerPreferences),
    exerciseRests: await entries(exerciseRests),
    cardioRecords: await cardioRecords.toArray(),
    flexibilityMeasurements: await flexibilityMeasurements.toArray(),
    bodyMeasurements: await bodyMeasurements.toArray(),
    bodySettings: await entries(bodySettings),
    videoAssociations: await readLinks(),
  }
}

export async function exportBackup() {
  const data = await db.transaction('r', tables, readData)
  validateData(data)
  const backup = { appId, formatVersion, schemaVersion, exportedAt: new Date().toISOString(), data }
  return JSON.stringify({ ...backup, checksum: await checksum(backup) })
}

async function checkRoute() {
  if (!nativeCardio) return
  const tracking = await nativeCardio.getTrackingState().catch(() => {
    throw new BackupError('No se pudo comprobar el estado del GPS. Inténtalo de nuevo.')
  })
  if (tracking.route) {
    throw new BackupError('Finaliza y guarda o descarta el recorrido GPS antes de restaurar.')
  }
}

async function currentState() {
  if (await timers.get('active')) {
    throw new BackupError('Finaliza o cierra el temporizador antes de restaurar.')
  }
  if (await sessions.where('stopwatch.status').anyOf('running', 'paused').first()) {
    throw new BackupError('Finaliza el cronómetro del entrenamiento antes de restaurar.')
  }
  return JSON.stringify(await readData())
}

async function replaceData(data: BackupData) {
  for (const table of replaced) await table.clear()
  await sessions.bulkAdd(data.sessions)
  await templateVersions.bulkAdd(data.templateVersions)
  await modeTemplates.bulkAdd(data.modeTemplates)
  await performances.bulkAdd(data.performances)
  await weightPreferences.bulkAdd(data.weightPreferences)
  await cardioRecords.bulkAdd(data.cardioRecords)
  await flexibilityMeasurements.bulkAdd(data.flexibilityMeasurements)
  await bodyMeasurements.bulkAdd(data.bodyMeasurements)
  await videoAssociations.bulkAdd(data.videoAssociations)
  for (const { key, value } of data.timerPreferences) await timerPreferences.add(value, key)
  for (const { key, value } of data.bodySettings) await bodySettings.add(value, key)
  await exerciseRests.bulkAdd(data.exerciseRests.map(({ value }) => value), data.exerciseRests.map(({ key }) => key))
}

export async function prepareRestore(text: string) {
  const { data, exportedAt } = await parseBackup(text)
  await checkRoute()
  const { before, missingVideo } = await db.transaction('r', tables, async () => {
    const before = await currentState()
    const available = new Set(await videoAssets.toCollection().primaryKeys())
    const missingVideo = data.videoAssociations.some((link) => link.type === 'local' && !available.has(link.assetId))
    return { before, missingVideo }
  })

  // La vista previa expone solo cantidades. La confirmación usa los mismos datos validados.
  return {
    exportedAt,
    missingVideo,
    sessions: data.sessions.length,
    performances: data.performances.length,
    routes: data.cardioRecords.length,
    measurements: data.bodyMeasurements.length + data.flexibilityMeasurements.length,
    async restore() {
      await checkRoute()
      await db.transaction('rw', tables, async () => {
        // También protege frente a cambios en otra pestaña mientras se revisaba la copia.
        if (await currentState() !== before) {
          throw new BackupError('Los datos cambiaron durante la revisión. Vuelve a elegir la copia.')
        }
        await replaceData(data)
      })
    },
  }
}
