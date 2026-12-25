import { dateId, localDate } from '../localDate'
import { db, flexibilityMeasurements } from './database'

export interface FlexibilityMeasurement {
  date: string
  distanceCm: number
}

export function readMeasurements(today: string) {
  return flexibilityMeasurements.where('date').belowOrEqual(today).reverse().toArray()
}

const changed = 'La medición cambió. Vuelve a abrirla desde el historial.'

export async function saveMeasurement(measurement: FlexibilityMeasurement, previous?: FlexibilityMeasurement) {
  const { date, distanceCm } = measurement
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || dateId(localDate(date)) !== date || date > dateId(new Date())) {
    return 'Elige una fecha válida hasta hoy.'
  }
  if (!Number.isFinite(distanceCm) || distanceCm < 0) return 'Escribe una distancia de cero o más centímetros.'

  return db.transaction('rw', flexibilityMeasurements, async () => {
    if (previous && (await flexibilityMeasurements.get(previous.date))?.distanceCm !== previous.distanceCm) {
      return changed
    }
    if (previous?.date !== date && await flexibilityMeasurements.get(date)) {
      return 'Ya hay una medición para esta fecha. Puedes editarla desde el historial.'
    }
    // Al corregir una fecha, ambas operaciones se confirman juntas.
    await flexibilityMeasurements.put(measurement)
    if (previous && previous.date !== date) await flexibilityMeasurements.delete(previous.date)
  })
}

export function deleteMeasurement(measurement: FlexibilityMeasurement) {
  return db.transaction('rw', flexibilityMeasurements, async () => {
    if ((await flexibilityMeasurements.get(measurement.date))?.distanceCm !== measurement.distanceCm) return changed
    await flexibilityMeasurements.delete(measurement.date)
  })
}
