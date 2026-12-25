import { isMeasurementDate } from '../localDate'
import { bodyMeasurements, bodySettings, db } from './database'

export interface BodyMeasurement {
  date: string
  weightKg?: number
  waistCm?: number
}

export function readBodyProgress(today: string) {
  return db.transaction('r', bodyMeasurements, bodySettings, async () => ({
    heightCm: await bodySettings.get('heightCm'),
    measurements: await bodyMeasurements.where('date').belowOrEqual(today).reverse().toArray(),
  }))
}

function positive(value: number) {
  return Number.isFinite(value) && value > 0
}

export async function saveHeight(heightCm: number) {
  if (!positive(heightCm)) return 'Escribe una altura mayor que cero.'
  await bodySettings.put(heightCm, 'heightCm')
}

const changed = 'La medición cambió. Vuelve a abrirla desde el historial.'

async function hasChanged(previous: BodyMeasurement) {
  const saved = await bodyMeasurements.get(previous.date)
  return !saved || saved.weightKg !== previous.weightKg || saved.waistCm !== previous.waistCm
}

export async function saveBodyMeasurement(measurement: BodyMeasurement, previous?: BodyMeasurement) {
  const { date, weightKg, waistCm } = measurement
  if (!isMeasurementDate(date)) return 'Elige una fecha válida hasta hoy.'
  if (weightKg === undefined && waistCm === undefined) return 'Escribe el peso, la cintura o ambos.'
  if (weightKg !== undefined && !positive(weightKg)) return 'Escribe un peso mayor que cero.'
  if (waistCm !== undefined && !positive(waistCm)) return 'Escribe una cintura mayor que cero.'

  return db.transaction('rw', bodyMeasurements, async () => {
    if (!previous) {
      // Completar el día con los valores más recientes, incluso si se guardaron en otra pestaña.
      const saved = await bodyMeasurements.get(date)
      await bodyMeasurements.put({
        date,
        weightKg: weightKg ?? saved?.weightKg,
        waistCm: waistCm ?? saved?.waistCm,
      })
      return
    }
    if (await hasChanged(previous)) return changed
    if (date !== previous.date) {
      if (await bodyMeasurements.get(date)) return 'Ya hay una medición para esa fecha.'
      await bodyMeasurements.delete(previous.date)
    }
    await bodyMeasurements.put(measurement)
  })
}

export function deleteBodyMeasurement(measurement: BodyMeasurement) {
  return db.transaction('rw', bodyMeasurements, async () => {
    if (await hasChanged(measurement)) return changed
    await bodyMeasurements.delete(measurement.date)
  })
}
