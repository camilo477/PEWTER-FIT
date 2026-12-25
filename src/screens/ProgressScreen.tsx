import { useCallback, useState } from 'react'
import { BodyProgress, type BodySelection } from '../components/progress/BodyProgress'
import { CardioProgress, type CardioSelection } from '../components/progress/CardioProgress'
import { PeriodPicker, periodStart, ReadError, type Period } from '../components/progress/ProgressControls'
import { ExercisePicker } from '../components/progress/ExercisePicker'
import { FlexibilityProgress } from '../components/progress/FlexibilityProgress'
import { ProgressChart } from '../components/progress/ProgressChart'
import { StrengthHistory } from '../components/progress/StrengthHistory'
import { readStrengthExercises, readStrengthHistory } from '../db/strength'
import { useLocalQuery } from '../hooks/useLocalQuery'
import { localDate } from '../localDate'
import { setText, signedChange, type StrengthTrend } from '../strength'

const sections = [
  { id: 'strength', label: 'Fuerza' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'flexibility', label: 'Flexibilidad' },
  { id: 'body', label: 'Cuerpo' },
] as const

export interface ProgressSelection {
  section: typeof sections[number]['id']
  strength: StrengthSelection
  cardio: CardioSelection
  flexibilityMonths: Period
  body: BodySelection
}

interface StrengthSelection {
  exerciseId?: string
  trendId?: string
  months: Period
}

interface ProgressProps<T> {
  today: string
  selection: T
  onSelect: (selection: T) => void
  onOpen: (date: string) => void
}

function StrengthChart({ trend }: { trend: StrengthTrend }) {
  const data = trend.sessions.map((session) => ({
    id: session.date, date: session.date, value: session.value,
    result: setText(trend, session), caption: trend.label,
  }))
  return <ProgressChart data={data} label={trend.label} unit={trend.unit} />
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

function StrengthProgress({ today, selection, onSelect, onOpen }: ProgressProps<StrengthSelection>) {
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

  const start = periodStart(today, months)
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
          <PeriodPicker months={months} onChange={(months) => onSelect({ ...selection, months })} />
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

export function ProgressScreen({ today, selection, onSelect, onOpen }: ProgressProps<ProgressSelection>) {
  const { section } = selection
  return (
    <>
      <h1 className="text-2xl font-bold tracking-[-0.045em]">Progreso</h1>
      <div role="group" aria-label="Tipo de progreso" className="mt-3 mb-4 flex flex-wrap justify-between gap-x-2 border-b border-divider sm:justify-start sm:gap-x-6">
        {sections.map(({ id, label }) => (
          <button key={id} id={id} type="button" aria-pressed={section === id}
            className="min-h-11 border-b-2 border-transparent text-base min-[390px]:text-lg font-semibold tracking-tight text-muted aria-pressed:border-accent aria-pressed:text-primary"
            onClick={() => onSelect({ ...selection, section: id })}>
            {label}
          </button>
        ))}
      </div>
      <section aria-labelledby={section}>
        {section === 'strength' && (
          <StrengthProgress today={today} selection={selection.strength} onOpen={onOpen}
            onSelect={(strength) => onSelect({ ...selection, strength })} />
        )}
        {section === 'cardio' && (
          <CardioProgress today={today} selection={selection.cardio} onOpen={onOpen}
            onSelect={(cardio) => onSelect({ ...selection, cardio })} />
        )}
        {section === 'flexibility' && (
          <FlexibilityProgress today={today} months={selection.flexibilityMonths}
            onPeriod={(flexibilityMonths) => onSelect({ ...selection, flexibilityMonths })} />
        )}
        {section === 'body' && (
          <BodyProgress today={today} selection={selection.body}
            onSelect={(body) => onSelect({ ...selection, body })} />
        )}
      </section>
    </>
  )
}
