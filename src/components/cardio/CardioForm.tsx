import { useState } from 'react'
import { distanceText, durationText, paceText, type Activity, type CardioRecord, type CardioResult } from '../../cardio'
import { saveCardio } from '../../db/cardio'
import { Dialog } from '../Dialog'

export function ActivityChoice({ value, onChange }: { value: Activity; onChange: (value: Activity) => void }) {
  return (
    <div role="group" aria-label="Actividad" className="grid grid-cols-2 gap-1 rounded-xl bg-canvas p-1 text-sm">
      <button type="button" className="video-tab" aria-pressed={value === 'walking'}
        onClick={() => onChange('walking')}>Caminar</button>
      <button type="button" className="video-tab" aria-pressed={value === 'running'}
        onClick={() => onChange('running')}>Trotar</button>
    </div>
  )
}

export function RouteMetrics({ distanceMeters, durationMs }: CardioResult) {
  return (
    <dl className="flex flex-wrap justify-between gap-x-2 gap-y-3 text-sm font-medium tabular-nums">
      <div><dt className="mb-1 text-xs text-muted">Distancia</dt><dd>{distanceText(distanceMeters)}</dd></div>
      <div><dt className="mb-1 text-xs text-muted">Duración</dt><dd>{durationText(durationMs)}</dd></div>
      <div><dt className="mb-1 text-xs text-muted">Ritmo promedio</dt><dd>{paceText(distanceMeters, durationMs)}</dd></div>
    </dl>
  )
}

interface FormProps {
  date: string
  exerciseId: string
  activity: Activity
  record?: CardioRecord
  pending?: CardioResult
  onSaved: () => void | Promise<void>
  onClose: () => void
}

export function CardioForm({ date, exerciseId, activity, record, pending, onSaved, onClose }: FormProps) {
  const previous = record ?? pending
  const [id] = useState(() => previous?.id ?? crypto.randomUUID())
  const [activityType, setActivity] = useState(previous?.activityType ?? activity)
  const initialKm = previous?.distanceMeters
    ? String(Number((previous.distanceMeters / 1000).toFixed(5))).replace('.', ',') : ''
  const [km, setKm] = useState(initialKm)
  const seconds = previous ? Math.floor(previous.durationMs / 1000) : 0
  const [min, setMin] = useState(seconds ? String(Math.floor(seconds / 60)) : '')
  const [sec, setSec] = useState(seconds ? String(seconds % 60) : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const meters = /^(?:\d+|\d*[.,]\d+)$/.test(km.trim()) ? Number(km.replace(',', '.')) * 1000 : 0
  const duration = /^\d*$/.test(min) && /^\d{0,2}$/.test(sec) && Number(sec) < 60
    ? (Number(min) * 60 + Number(sec)) * 1000 : 0
  const validDistance = Number.isFinite(meters) && meters > 0
  const validTime = Number.isSafeInteger(duration) && duration > 0

  async function save() {
    if (busy) return
    if (!validDistance) return setError('Escribe una distancia positiva en kilómetros.')
    if (!validTime) return setError('Indica una duración positiva con segundos de 0 a 59.')
    setBusy(true)
    setError('')
    try {
      // Al cambiar solo la actividad se mantiene la precisión original del GPS.
      const durationMs = previous && duration === seconds * 1000 ? previous.durationMs : duration
      const distanceMeters = previous && km === initialKm ? previous.distanceMeters : meters
      await saveCardio({
        id, date, exerciseId, activityType, distanceMeters, durationMs,
        startedAt: previous?.startedAt, finishedAt: previous?.finishedAt,
      }, 'manual', record)
      await onSaved()
    } catch {
      setError('No se pudo guardar el recorrido. Inténtalo de nuevo.')
      setBusy(false)
    }
  }

  return (
    <Dialog title={record ? 'Corregir recorrido' : 'Registrar manualmente'} busy={busy} onClose={onClose}>
      <form className="exercise-form space-y-4" onSubmit={(event) => { event.preventDefault(); void save() }}>
        <ActivityChoice value={activityType} onChange={setActivity} />
        <label>Distancia (km)
          <input name="km" inputMode="decimal" value={km} onChange={(event) => setKm(event.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>Minutos
            <input name="minutes" inputMode="numeric" value={min} onChange={(event) => setMin(event.target.value)} />
          </label>
          <label>Segundos
            <input name="seconds" inputMode="numeric" value={sec} onChange={(event) => setSec(event.target.value)} />
          </label>
        </div>
        <p className="flex justify-between text-sm text-muted">Ritmo promedio
          <span className="text-primary tabular-nums">{validDistance && validTime ? paceText(meters, duration) : '—'}</span>
        </p>
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className="action-cancel" disabled={busy} onClick={onClose}>Cancelar</button>
          <button type="submit" className="action-confirm" disabled={busy}>Guardar recorrido</button>
        </div>
      </form>
    </Dialog>
  )
}
