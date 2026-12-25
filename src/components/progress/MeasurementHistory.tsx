import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { localDate } from '../../localDate'
import { Dialog } from '../Dialog'
import { Confirmation } from '../editor/RoutineDialog'

const dates = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' })

export function measurementDate(date: string) {
  return dates.format(localDate(date))
}

interface HistoryProps<T> {
  measurements: T[]
  format: (item: T) => string
  onEdit: (item: T) => void
  onDelete: (item: T) => Promise<string | undefined>
}

export function MeasurementHistory<T extends { date: string }>({
  measurements, format, onEdit, onDelete,
}: HistoryProps<T>) {
  const [selected, setSelected] = useState<T>()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  function close() {
    setSelected(undefined)
    setConfirming(false)
    setError(undefined)
  }

  async function remove() {
    if (!selected || busy) return
    setBusy(true)
    try {
      const message = await onDelete(selected)
      if (message) setError(message)
      else close()
    } catch {
      setError('No se pudo eliminar la medición. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  if (!measurements.length) return <p className="pt-5 text-sm text-muted">No hay mediciones en este periodo.</p>

  return (
    <section className="mt-6 pb-5">
      <h3 className="mb-1 text-base font-semibold tracking-tight">Historial</h3>
      <ol className="divide-y divide-divider tabular-nums">
        {measurements.map((item) => (
          <li key={item.date} className="flex min-h-13 items-center gap-3 text-sm">
            <time className="mr-auto shrink-0 text-muted" dateTime={item.date}>{measurementDate(item.date)}</time>
            <span className="text-right font-medium wrap-anywhere">{format(item)}</span>
            <button type="button" className="icon-button -mr-2 text-muted" aria-haspopup="dialog"
              aria-label={`Opciones de la medición del ${measurementDate(item.date)}`}
              onClick={() => setSelected(item)}>
              <Ellipsis size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      {selected && (confirming ? (
        <Confirmation title="¿Eliminar esta medición?" confirm="Eliminar" busy={busy} onConfirm={remove} onClose={close}>
          <p className="text-sm text-muted">{measurementDate(selected.date)} · {format(selected)}</p>
          {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        </Confirmation>
      ) : (
        <Dialog title={measurementDate(selected.date)} subtitle={format(selected)} onClose={close}>
          <div className="divide-y divide-divider">
            <button type="button" className="video-option" onClick={() => { close(); onEdit(selected) }}>
              <Pencil size={18} aria-hidden="true" /> Editar medición
            </button>
            <button type="button" className="video-option text-accent" onClick={() => setConfirming(true)}>
              <Trash2 size={18} aria-hidden="true" /> Eliminar medición
            </button>
          </div>
        </Dialog>
      ))}
    </section>
  )
}
