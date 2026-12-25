import { useCallback, useState } from 'react'
import { moveMonth } from '../calendar'
import { ExercisePicker } from '../components/progress/ExercisePicker'
import { StrengthChart } from '../components/progress/StrengthChart'
import { StrengthHistory } from '../components/progress/StrengthHistory'
import { readStrengthExercises, readStrengthHistory } from '../db/strength'
import { useLocalQuery } from '../hooks/useLocalQuery'
import { localDate } from '../localDate'
import { setText, signedChange, type StrengthTrend } from '../strength'

const periods = [
  { months: 1, label: '1 mes' },
  { months: 3, label: '3 meses' },
  { months: 6, label: '6 meses' },
  { months: 12, label: '1 año' },
  { months: 0, label: 'Todo' },
] as const

export interface StrengthSelection {
  exerciseId?: string
  trendId?: string
  months: typeof periods[number]['months']
}

interface ProgressProps {
  today: string
  selection: StrengthSelection
  onSelect: (selection: StrengthSelection) => void
  onOpen: (date: string) => void
}

function LatestSession({ trend, today }: { trend: StrengthTrend; today: string }) {
  const latest = trend.sessions[0]!
  const previous = trend.sessions[1]
  const difference = previous && latest.value - previous.value
  const date = localDate(latest.date).toLocaleDateString('es-ES', {
    day: 'numeric', month: 'long', year: latest.date.slice(0, 4) !== today.slice(0, 4) ? 'numeric' : undefined,
  })

  return (
    <div className="mt-5 tabular-nums">
      <p className="text-sm text-muted">Última sesión · <time dateTime={latest.date}>{date}</time></p>
      <p className="mt-1 text-xl font-semibold tracking-tight">{setText(trend, latest, latest.best, true)}</p>
      {difference !== undefined && (
        <p className="mt-1 text-[0.8125rem] text-muted">
          {signedChange.format(difference)} {trend.unit} respecto a la sesión anterior
        </p>
      )}
    </div>
  )
}

function ReadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-2 py-3 text-sm">
      No se pudo cargar el progreso.
      <button className="min-h-11 font-medium text-accent" onClick={onRetry}>Reintentar</button>
    </div>
  )
}

function StrengthProgress({ today, selection, onSelect, onOpen }: ProgressProps) {
  const [attempt, setAttempt] = useState(0)
  const retry = () => setAttempt((value) => value + 1)
  const catalog = useLocalQuery(today, readStrengthExercises, attempt)
  const exercises = catalog?.data
  const selected = exercises?.find(({ id }) => id === selection.exerciseId) ?? exercises?.[0]
  const readHistory = useCallback((id: string) => readStrengthHistory(id, today), [today])
  const history = useLocalQuery(selected?.id, readHistory, attempt)
  const trends = history?.data
  const trend = trends?.find(({ id }) => id === selection.trendId) ?? trends?.[0]
  const { months } = selection

  if (catalog?.failed) return <ReadError onRetry={retry} />
  if (!exercises || !selected) return <p role="status" className="text-sm text-muted">Cargando ejercicios…</p>

  const start = months ? moveMonth(today, -months) : ''
  const visible = trend && { ...trend, sessions: trend.sessions.filter(({ date }) => date >= start) }

  return (
    <>
      <ExercisePicker exercises={exercises} selected={selected} mode={trends?.length === 1 ? trend?.label : undefined}
        onSelect={(exerciseId) => onSelect({ exerciseId, months })} />
      {history?.failed ? <ReadError onRetry={retry} /> : !trends ? (
        <p role="status" className="pt-5 text-sm text-muted">Cargando series…</p>
      ) : !trend || !visible ? (
        <p className="pt-5 text-sm/6 text-muted">Todavía no tienes series registradas para este ejercicio.</p>
      ) : (
        <>
          {trends.length > 1 && (
            <select aria-label="Modalidad" value={trend.id}
              className="mt-1 min-h-11 max-w-full bg-canvas text-sm text-muted"
              onChange={(event) => onSelect({ ...selection, trendId: event.target.value })}>
              {trends.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          )}
          <LatestSession trend={trend} today={today} />
          {visible.sessions.length > 1 && <StrengthChart key={selected.id + trend.id + months} trend={visible} />}
          <div role="group" aria-label="Periodo" className="mt-4 flex justify-between rounded-xl bg-surface p-1">
            {periods.map((period) => (
              <button key={period.months} type="button" aria-pressed={months === period.months}
                className="min-h-11 grow rounded-lg text-[0.8125rem] font-medium text-muted aria-pressed:bg-accent-dark aria-pressed:text-accent"
                onClick={() => onSelect({ ...selection, months: period.months })}>
                {period.label}
              </button>
            ))}
          </div>
          {visible.sessions.length ? (
            <StrengthHistory key={selected.id + trend.id} trend={visible} onOpen={onOpen} />
          ) : (
            <p className="pt-5 text-sm text-muted">No hay registros en este periodo.</p>
          )}
        </>
      )}
    </>
  )
}

export function ProgressScreen(props: ProgressProps) {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-[-0.045em]">Progreso</h1>
      <section aria-labelledby="strength">
        <h2 id="strength" className="mt-5 mb-3 text-lg font-semibold tracking-tight">Fuerza</h2>
        <StrengthProgress {...props} />
      </section>
    </>
  )
}
