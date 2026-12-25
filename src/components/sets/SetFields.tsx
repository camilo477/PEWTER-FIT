import { Check, CircleMinus, Eraser, Minus, Plus, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { hasValues, usesWeight, type suggestSets } from '../../performance'
import type { SetAction, SetExercise, WeightSettings } from '../../types/performance'
import { Confirmation } from '../editor/RoutineDialog'
import { useTimer } from '../timers/TimerProvider'

type Column = 'weight' | 'amount'
interface ActiveField {
  id: string
  column: Column
  text: string
  base: number
  changed: boolean
}

interface SetFieldsProps {
  rows: ReturnType<typeof suggestSets>
  done: number
  settings: WeightSettings
  date: string
  exercise: SetExercise
  onChange: (action: SetAction) => void
}

function format(value?: number | null) {
  return value == null ? '' : String(value).replace('.', ',')
}

function parse(text: string) {
  const value = text.trim().replace(',', '.')
  return /^(?:\d+|\d*\.\d+)$/.test(value) ? Number(value) : NaN
}

export function SetFields({ rows, done, settings, date, exercise, onChange }: SetFieldsProps) {
  const [active, setActive] = useState<ActiveField>()
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState<string>()
  const weighted = usesWeight(settings)
  const timed = 'seconds' in exercise
  const { start } = useTimer()
  // El toque en el reloj puede llegar entre el desenfoque y la lectura de la serie guardada.
  const pendingSeconds = useRef(new Map<string, number>())
  useEffect(() => {
    for (const { set } of rows) {
      if (pendingSeconds.current.get(set.id) === set.amount) pendingSeconds.current.delete(set.id)
    }
  }, [rows])
  const amountLabel = timed ? 'Segundos' : 'Repeticiones'
  const grid = `series-grid${weighted ? '' : ' no-weight'}${timed ? ' timed' : ''}`

  function commit() {
    setActive(undefined)
    if (!active?.changed || !active.text.trim()) return
    const { id, column, text } = active
    const value = parse(text)
    if (!Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER ||
        (column === 'amount' && (value === 0 || (!timed && !Number.isInteger(value))))) {
      setError(column === 'weight' ? 'Usa un peso de cero o más.' :
        timed ? 'Usa segundos positivos.' : 'Usa repeticiones enteras positivas.')
      return
    }
    if (timed && column === 'amount') pendingSeconds.current.set(id, value)
    onChange({ type: column, id, value })
  }

  function step(direction: number) {
    if (!active) return
    const weight = active.column === 'weight'
    const parsed = parse(active.text)
    const base = Number.isFinite(parsed) ? parsed : active.base
    const value = Math.max(weight ? 0 : 1, base + direction * (weight ? 2.5 : 1))
    setActive({ ...active, text: format(Number(value.toFixed(6))), changed: true })
  }

  function input(column: Column, index: number) {
    const row = rows[index]!
    const { id } = row.set
    const actual = format(row.set[column])
    const focused = active?.id === id && active.column === column
    const weight = column === 'weight'
    return (
      <input
        className="series-value"
        aria-label={`${weight ? `Peso en ${settings.unit}` : amountLabel}, serie ${index + 1}`}
        inputMode={weight || timed ? 'decimal' : 'numeric'}
        autoComplete="off"
        placeholder={format(row[column]) || '—'}
        value={focused ? active.text : actual}
        onFocus={(event) => {
          setError('')
          setActive({ id, column, text: actual, base: row[column] ?? 0, changed: false })
          event.target.select()
        }}
        onChange={(event) => {
          setActive({ id, column, text: event.target.value, base: row[column] ?? 0, changed: true })
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            step(event.key === 'ArrowUp' ? 1 : -1)
          }
        }}
      />
    )
  }

  return (
    <>
      <div className={`${grid} mb-1 text-[0.8125rem] text-muted`} aria-hidden="true">
        <span>Serie</span>
        {weighted && <span>Peso ({settings.unit})</span>}
        <span>{timed ? 'Segundos' : 'Reps'}</span>
        {timed && <span />}
        <span>{done ? `${done}/${rows.length}` : 'Hecho'}</span>
      </div>
      <div className="space-y-1.5">
        {rows.map(({ set, amount, weight }, index) => (
          <div className={grid} key={set.id} data-done={set.completed}>
            {set.additional ? (
              <button
                type="button"
                aria-label={`Quitar serie ${index + 1}`}
                className="flex size-11 items-center justify-center gap-1 text-sm text-muted"
                onClick={() => hasValues(set) ? setRemoving(set.id) : onChange({ type: 'remove', id: set.id, confirmed: false })}
              >
                <CircleMinus size={15} aria-hidden="true" />{index + 1}
              </button>
            ) : <span className="text-sm text-muted">{index + 1}</span>}
            {weighted && input('weight', index)}
            {input('amount', index)}
            {timed && (
              <button type="button" className="icon-button text-accent disabled:opacity-30"
                aria-label={`Iniciar temporizador de serie ${index + 1}`} disabled={set.completed}
                onClick={() => start({
                  kind: 'set', date, exerciseId: exercise.id, name: exercise.name, per: exercise.per,
                  setId: set.id, number: index + 1, weight,
                }, pendingSeconds.current.get(set.id) ?? amount)}>
                <Timer size={19} aria-hidden="true" />
              </button>
            )}
            <label className="relative grid size-11 cursor-pointer place-items-center">
              <input
                type="checkbox" className="sr-only" aria-label={`Completar serie ${index + 1}`}
                checked={set.completed}
                onChange={() => onChange({ type: 'toggle', id: set.id, amount, weight })}
              />
              <span className="check-circle grid size-[1.375rem] place-items-center rounded-full border-2">
                <Check size={14} strokeWidth={3} aria-hidden="true" />
              </span>
            </label>
          </div>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-accent" role="alert">{error}</p>}
      <div className="mt-1 flex flex-wrap items-center justify-between">
        <button className="flex min-h-11 items-center gap-1 text-sm font-medium text-accent"
          onClick={() => onChange({ type: 'add' })}>
          <Plus size={16} aria-hidden="true" /> Agregar serie
        </button>
        {active && (
          <div className="flex text-muted" onPointerDown={(event) => event.preventDefault()}>
            {active.column === 'weight' && (
              <button className="icon-button" aria-label="Dejar sin peso" onClick={() => {
                onChange({ type: 'weight', id: active.id, value: null })
                setActive({ ...active, text: '', base: 0, changed: false })
              }}>
                <Eraser size={17} aria-hidden="true" />
              </button>
            )}
            <button className="icon-button" aria-label="Disminuir valor" onClick={() => step(-1)}><Minus size={19} /></button>
            <button className="icon-button" aria-label="Aumentar valor" onClick={() => step(1)}><Plus size={19} /></button>
          </div>
        )}
      </div>
      {removing && (
        <Confirmation
          title="¿Quitar esta serie adicional?"
          confirm="Quitar serie"
          onClose={() => setRemoving(undefined)}
          onConfirm={() => {
            onChange({ type: 'remove', id: removing, confirmed: true })
            setRemoving(undefined)
          }}
        >
          <p className="text-sm text-muted">Se eliminarán los valores registrados en esta serie.</p>
        </Confirmation>
      )}
    </>
  )
}
