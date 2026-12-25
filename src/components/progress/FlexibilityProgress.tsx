import { Plus } from 'lucide-react'
import { useState } from 'react'
import {
  deleteMeasurement, readMeasurements, saveMeasurement, type FlexibilityMeasurement,
} from '../../db/flexibility'
import { useLocalQuery } from '../../hooks/useLocalQuery'
import { Dialog } from '../Dialog'
import { measurementDate, MeasurementHistory } from './MeasurementHistory'
import { ProgressChart } from './ProgressChart'
import { PeriodPicker, periodStart, ReadError, type Period } from './ProgressControls'

const centimeters = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 10, useGrouping: false })

function distance(value: number) {
  return `${centimeters.format(value)} cm`
}

function difference(latest: number, reference: number) {
  if (latest === reference) return 'Sin cambios'
  return `${distance(Math.abs(latest - reference))} ${latest < reference ? 'menos' : 'más'}`
}

function LatestMeasurement({ measurements }: { measurements: FlexibilityMeasurement[] }) {
  const [latest, previous] = measurements
  if (!latest) return null
  const { date, distanceCm } = latest
  return (
    <div className="mt-4 space-y-1 text-sm text-muted tabular-nums">
      <p>Última medición · <time dateTime={date}>{measurementDate(date)}</time></p>
      <p className="text-xl font-semibold tracking-tight text-primary wrap-anywhere">
        {distanceCm === 0 ? '0 cm · Has tocado los pies' : `${distance(distanceCm)} ${distanceCm === 1 ? 'restante' : 'restantes'}`}
      </p>
      {previous && (
        <p>
          {difference(distanceCm, previous.distanceCm)}{' '}
          {measurements.length === 2 ? 'desde la primera medición' : 'respecto a la medición anterior'}
        </p>
      )}
      {measurements.length > 2 && (
        <p>{difference(distanceCm, measurements.at(-1)!.distanceCm)} desde el inicio</p>
      )}
    </div>
  )
}

interface DialogProps {
  today: string
  measurement?: FlexibilityMeasurement
  onClose: () => void
}

function MeasurementDialog({ today, measurement, onClose }: DialogProps) {
  const [date, setDate] = useState(measurement?.date ?? today)
  const [text, setText] = useState(measurement ? centimeters.format(measurement.distanceCm) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function submit() {
    if (busy) return
    setBusy(true)
    setError(undefined)
    try {
      const value = text.trim().replace(',', '.')
      const distanceCm = /^(?:\d+|\d*\.\d+)$/.test(value) ? Number(value) : NaN
      const message = await saveMeasurement({ date, distanceCm }, measurement)
      if (message) setError(message)
      else onClose()
    } catch {
      setError('No se pudo guardar el cambio. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog title={measurement ? 'Editar medición' : 'Registrar medición'} onClose={onClose} busy={busy}>
      <form className="exercise-form space-y-4" noValidate onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <label>Fecha
          <input name="date" type="date" max={today} value={date} required disabled={busy}
            onChange={(event) => setDate(event.target.value)} />
        </label>
        <label>Distancia restante (cm)
          <input name="distanceCm" inputMode="decimal" value={text} required disabled={busy}
            onChange={(event) => setText(event.target.value)} />
        </label>
        <p className="text-sm text-muted">
          Mide en condiciones similares y sin forzar el movimiento. Si tocas los dedos de los pies, escribe 0.
        </p>
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        <div className="flex gap-3">
          <button type="button" className="action-cancel" disabled={busy} onClick={onClose}>Cancelar</button>
          <button type="submit" className="action-confirm" disabled={busy}>Guardar</button>
        </div>
      </form>
    </Dialog>
  )
}

interface FlexibilityProps {
  today: string
  months: Period
  onPeriod: (months: Period) => void
}

export function FlexibilityProgress({ today, months, onPeriod }: FlexibilityProps) {
  const [attempt, setAttempt] = useState(0)
  const [dialog, setDialog] = useState<'new' | FlexibilityMeasurement>()
  const history = useLocalQuery(today, readMeasurements, attempt)
  const measurements = history?.data
  const start = periodStart(today, months)
  const visible = measurements?.filter(({ date }) => date >= start) ?? []

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">Alcance hacia los pies</h2>
        <button type="button" aria-haspopup="dialog" onClick={() => setDialog('new')}
          className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-medium text-accent">
          <Plus size={16} aria-hidden="true" /> Registrar
        </button>
      </div>
      {history?.failed ? <ReadError onRetry={() => setAttempt((n) => n + 1)} /> : !measurements ? (
        <p role="status" className="pt-3 text-sm text-muted">Cargando mediciones…</p>
      ) : !measurements.length ? (
        <p className="mt-2 text-sm/6 text-muted">
          Registra cuántos centímetros separan las puntas de los dedos de las manos de los dedos de los pies.
        </p>
      ) : (
        <>
          <LatestMeasurement measurements={measurements} />
          {visible.length > 1 && (
            <ProgressChart label="Alcance hacia los pies" unit="cm" inverted data={visible.map(({ date, distanceCm }) => ({
              id: date, date, value: distanceCm, result: distance(distanceCm),
              caption: distanceCm === 0 ? 'Has tocado los pies' : 'Distancia restante',
            }))} />
          )}
          <PeriodPicker months={months} onChange={onPeriod} />
          <MeasurementHistory measurements={visible} format={(item) => distance(item.distanceCm)}
            onEdit={setDialog} onDelete={deleteMeasurement} />
        </>
      )}
      {dialog && <MeasurementDialog today={today} measurement={dialog === 'new' ? undefined : dialog}
        onClose={() => setDialog(undefined)} />}
    </>
  )
}
