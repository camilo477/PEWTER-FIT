import { useState } from 'react'
import { saveBodyMeasurement, saveHeight, type BodyMeasurement } from '../../db/body'
import { Dialog } from '../Dialog'
import { Confirmation } from '../editor/RoutineDialog'

export type BodyAction = 'height' | 'new' | BodyMeasurement

interface BodyFormProps {
  action: BodyAction
  today: string
  heightCm?: number
  measurements: BodyMeasurement[]
  onClose: () => void
}

function decimal(text: string) {
  const value = text.trim().replace(',', '.')
  if (!value) return undefined
  return /^(?:\d+|\d*\.\d+)$/.test(value) ? Number(value) : NaN
}

function inputText(value?: number) {
  return value?.toString().replace('.', ',') ?? ''
}

export function BodyForm({ action, today, heightCm, measurements, onClose }: BodyFormProps) {
  const previous = typeof action === 'object' ? action : undefined
  const [date, setDate] = useState(previous?.date ?? today)
  const [weight, setWeight] = useState(inputText(previous?.weightKg))
  const [waist, setWaist] = useState(inputText(previous?.waistCm))
  const [height, setHeight] = useState(inputText(heightCm))
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const saved = action === 'new' && measurements.find((item) => item.date === date)
  const title = action === 'height' ? 'Altura' : previous ? 'Editar medición' : 'Registrar medición'
  const weightKg = decimal(weight)
  const waistCm = decimal(waist)
  const removed = previous?.weightKg && weightKg === undefined ? 'el peso'
    : previous?.waistCm && waistCm === undefined ? 'la cintura' : undefined

  async function submit() {
    if (busy) return
    if (!confirming && removed && (weightKg || waistCm)) {
      setConfirming(true)
      return
    }
    setConfirming(false)
    setBusy(true)
    setError(undefined)
    try {
      const message = action === 'height'
        ? await saveHeight(decimal(height) ?? NaN)
        : await saveBodyMeasurement({ date, weightKg, waistCm }, previous)
      if (message) setError(message)
      else onClose()
    } catch {
      setError('No se pudo guardar el cambio. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  if (confirming) return (
    <Confirmation title={`¿Eliminar ${removed} de esta medición?`} confirm="Eliminar"
      onConfirm={submit} onClose={() => setConfirming(false)} />
  )

  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <form className="exercise-form space-y-4" noValidate onSubmit={(event) => { event.preventDefault(); void submit() }}>
        {action === 'height' ? (
          <label>Altura (cm)
            <input name="heightCm" inputMode="decimal" required value={height} disabled={busy}
              onChange={(event) => setHeight(event.target.value)} />
          </label>
        ) : (
          <>
            <label>Fecha
              <input name="date" type="date" max={today} required value={date} disabled={busy}
                onChange={(event) => setDate(event.target.value)} />
            </label>
            <label>Peso corporal (kg)
              <input name="weightKg" inputMode="decimal" value={weight} disabled={busy}
                placeholder={saved ? inputText(saved.weightKg) : undefined}
                onChange={(event) => setWeight(event.target.value)} />
            </label>
            <label>Perímetro de cintura (cm)
              <input name="waistCm" inputMode="decimal" value={waist} disabled={busy}
                placeholder={saved ? inputText(saved.waistCm) : undefined}
                onChange={(event) => setWaist(event.target.value)} />
            </label>
            {!previous && (!error || saved) && <p className="text-sm text-muted">{saved
              ? 'Los campos que dejes vacíos conservarán el valor guardado para esta fecha.'
              : 'Puedes registrar el peso, la cintura o ambos.'}</p>}
          </>
        )}
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        <div className="flex gap-3">
          <button type="button" className="action-cancel" disabled={busy} onClick={onClose}>Cancelar</button>
          <button type="submit" className="action-confirm" disabled={busy}>Guardar</button>
        </div>
      </form>
    </Dialog>
  )
}
