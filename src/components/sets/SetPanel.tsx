import { SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { observeReference, type SetReference } from '../../db/performances'
import { useExercisePanel } from '../../hooks/useExercisePanel'
import { hasValues, kindOf, modeLabels, plannedSets, suggestSets, usesWeight } from '../../performance'
import type { ExercisePerformance, SetAction, SetExercise, WeightMode, WeightSettings, WeightUnit } from '../../types/performance'
import { useTimer } from '../timers/TimerProvider'
import { RestSettings, TimerSettings } from '../timers/TimerSettings'
import { SetFields } from './SetFields'

interface SetPanelProps {
  date: string
  exercise: SetExercise
  record?: ExercisePerformance
  done: number
  onChange: (action: SetAction) => void
}

function previousResults(previous: ExercisePerformance) {
  return previous.sets.filter((row) => row.completed).map((row) => {
    const load = row.weight == null ? '' : `${row.weight.toLocaleString('es-ES')} ${previous.unit} × `
    const unit = previous.kind === 'seconds' ? ' s' : load ? '' : ' reps'
    return <span key={row.id}>{load}{row.amount?.toLocaleString('es-ES')}{unit}</span>
  })
}

export function SetPanel({ date, exercise, record, done, onChange }: SetPanelProps) {
  const [reference, setReference] = useState<SetReference | null>()
  const [attempt, setAttempt] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { preferences: timers } = useTimer()
  const kind = kindOf(exercise)
  const panel = useExercisePanel(!!reference)

  useEffect(() => {
    setReference(undefined)
    return observeReference(date, exercise, setReference)
  }, [date, exercise.id, exercise.per, kind, attempt])

  if (!reference) {
    return (
      <div id={`sets-${exercise.id}`} className="pb-3 text-sm text-muted" role="status">
        {reference === null ? (
          <>No se pudieron leer las series.{' '}
            <button className="min-h-11 text-accent" onClick={() => setAttempt(attempt + 1)}>Reintentar</button>
          </>
        ) : 'Cargando series…'}
      </div>
    )
  }

  const { preferences, previous, rest } = reference
  const settings = record ?? preferences
  const rows = suggestSets(exercise, record?.sets ?? plannedSets(exercise.sets), settings, previous)
  const per = exercise.per === 'side' ? 'Por lado' : exercise.per === 'leg' ? 'Por pierna' : ''
  const load = usesWeight(settings) ? ` · ${settings.unit}` : ''
  const configure = (change: Partial<WeightSettings>) => onChange({ type: 'settings', change })

  return (
    <div ref={panel} id={`sets-${exercise.id}`} role="group" className="pb-2"
      aria-label={`${exercise.name}, ${done} de ${rows.length} series completadas`}>
      <div className="-mt-1 flex min-h-11 items-center justify-between gap-1 text-[0.8125rem] text-muted">
        <button
          type="button"
          className="flex min-h-11 items-center gap-2 text-left hover:text-primary"
          aria-expanded={settingsOpen}
          aria-label={`Configurar carga y descanso de ${exercise.name}`}
          onClick={() => setSettingsOpen(!settingsOpen)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          <span>
            {settings.mode === 'none' ? 'Sin peso' : modeLabels[settings.mode]}{load} ·{' '}
            <span className="inline-block">{timers.automatic && rest ? `Descanso ${rest} s` : 'Sin descanso'}</span>
          </span>
        </button>
        {per && <span className="shrink-0">{per}</span>}
      </div>
      {settingsOpen && (
        <div className="exercise-form space-y-2 pb-3">
          <div className="flex gap-2">
            <label className="flex-1">
              Método de carga
              <select name="mode" value={preferences.mode}
                onChange={(event) => configure({ mode: event.target.value as WeightMode })}>
                {Object.entries(modeLabels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            {usesWeight(preferences) && (
              <label className="w-20">
                Unidad
                <select name="unit" value={preferences.unit}
                  onChange={(event) => configure({ unit: event.target.value as WeightUnit })}>
                  <option value="kg">kg</option>
                  <option value="lb">lb</option>
                </select>
              </label>
            )}
          </div>
          {record?.sets.some(hasValues) && (
            <p className="text-[0.8125rem] text-muted">
              Los cambios se aplicarán a las próximas sesiones. Esta conserva su carga original.
            </p>
          )}
          <RestSettings key={rest} exerciseId={exercise.id} seconds={rest} />
          <TimerSettings showRest />
        </div>
      )}
      {previous && (
        <div className="pb-3 text-[0.8125rem]/5">
          <p className="text-muted">Última sesión{previous.mode !== settings.mode && ` (${modeLabels[previous.mode]})`}</p>
          <p className="flex flex-wrap gap-x-4 font-medium tabular-nums wrap-anywhere">{previousResults(previous)}</p>
        </div>
      )}
      <SetFields rows={rows} done={done} settings={settings} date={date} exercise={exercise} onChange={onChange} />
    </div>
  )
}
