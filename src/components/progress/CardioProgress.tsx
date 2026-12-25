import { ChevronRight } from 'lucide-react'
import { useCallback, useState } from 'react'
import { distanceText, durationText, paceSeconds, paceText, type Activity, type CardioRecord } from '../../cardio'
import { readCardioHistory } from '../../db/cardio'
import { useLocalQuery } from '../../hooks/useLocalQuery'
import { localDate } from '../../localDate'
import { ActivityChoice } from '../cardio/CardioForm'
import { ProgressChart } from './ProgressChart'
import { PeriodPicker, periodStart, ReadError, type Period } from './ProgressControls'

export interface CardioSelection {
  activity: Activity
  months: Period
  metric: 'pace' | 'distance'
  routeId?: string
}

interface CardioProps {
  today: string
  selection: CardioSelection
  onSelect: (selection: CardioSelection) => void
  onOpen: (date: string) => void
}

const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' })

function sourceText(record: CardioRecord) {
  return record.source === 'gps' ? 'GPS' : 'Manual'
}

function routeText({ distanceMeters, durationMs }: CardioRecord) {
  return [distanceText(distanceMeters), durationText(durationMs), paceText(distanceMeters, durationMs)].join(' · ')
}

function CardioSummary({ records }: { records: CardioRecord[] }) {
  let meters = 0
  let ms = 0
  for (const record of records) {
    meters += record.distanceMeters
    ms += record.durationMs
  }
  return (
    <dl className="mt-5 flex flex-wrap justify-between gap-2 tabular-nums">
      <div>
        <dt className="text-[0.8125rem] text-muted">Distancia total</dt>
        <dd className="mt-1 text-base font-semibold tracking-tight min-[390px]:text-lg">{distanceText(meters)}</dd>
      </div>
      <div>
        <dt className="text-[0.8125rem] text-muted">Tiempo efectivo</dt>
        <dd className="mt-1 text-base font-semibold tracking-tight min-[390px]:text-lg">{durationText(ms)}</dd>
      </div>
      <div>
        <dt className="text-[0.8125rem] text-muted">Ritmo medio</dt>
        <dd className="mt-1 text-base font-semibold tracking-tight min-[390px]:text-lg">{paceText(meters, ms)}</dd>
      </div>
    </dl>
  )
}

function CardioChart({ records, selection, onSelect }: Pick<CardioProps, 'selection' | 'onSelect'> & { records: CardioRecord[] }) {
  const pace = selection.metric === 'pace'
  const data = records.flatMap((record) => {
    const { id, date, distanceMeters, durationMs } = record
    const value = pace ? paceSeconds(distanceMeters, durationMs) : distanceMeters / 1000
    if (value === undefined) return []
    return [{ id, date, value, result: sourceText(record), caption: routeText(record) }]
  })

  return (
    <>
      <div className="mt-4 flex items-center justify-between">
        <h3 className="text-base font-semibold tracking-tight">Evolución</h3>
        <div role="group" aria-label="Medición" className="-mr-2 flex gap-2 text-sm font-medium">
          {(['pace', 'distance'] as const).map((metric) => (
            <button key={metric} type="button" aria-pressed={selection.metric === metric}
              className="min-h-11 px-2 text-muted aria-pressed:text-accent"
              onClick={() => onSelect({ ...selection, metric })}>
              {metric === 'pace' ? 'Ritmo' : 'Distancia'}
            </button>
          ))}
        </div>
      </div>
      {data.length > 1 ? (
        <ProgressChart data={data} label={pace ? 'Ritmo' : 'Distancia'} unit={pace ? 'min/km' : 'km'}
          selectedId={selection.routeId} onSelect={(routeId) => onSelect({ ...selection, routeId })} />
      ) : (
        <p className="py-3 text-sm text-muted">Para comparar ritmos hacen falta dos recorridos de al menos 10 metros.</p>
      )}
    </>
  )
}

function CardioHistory({ records, onOpen }: { records: CardioRecord[]; onOpen: CardioProps['onOpen'] }) {
  return (
    <section className="mt-6 pb-5">
      <h3 className="mb-1 text-base font-semibold tracking-tight">Historial</h3>
      <ol className="divide-y divide-divider tabular-nums">
        {records.map((record) => (
          <li key={record.id}>
            <button type="button" className="flex w-full items-center justify-between gap-2 py-3 text-left"
              onClick={() => onOpen(record.date)}>
              <span>
                <span className="sr-only">Ver entrenamiento del </span>
                <time className="text-sm text-muted" dateTime={record.date}>{dateFormat.format(localDate(record.date))}</time>
                <span className="text-xs text-muted"> · {sourceText(record)}</span>
                <span className="mt-1 block text-sm font-medium">{routeText(record)}</span>
              </span>
              <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function CardioProgress({ today, selection, onSelect, onOpen }: CardioProps) {
  const [attempt, setAttempt] = useState(0)
  const { activity, months } = selection
  const start = periodStart(today, months)
  const read = useCallback(() => readCardioHistory(activity, start, today), [activity, start, today])
  const history = useLocalQuery(`${activity}:${start}:${today}`, read, attempt)
  const records = history?.data

  return (
    <>
      <ActivityChoice value={activity} onChange={(activity) => onSelect({ ...selection, activity, routeId: undefined })} />
      {records && records.length > 0 && <CardioSummary records={records} />}
      {records && records.length > 1 && (
        <CardioChart records={records} selection={selection} onSelect={onSelect} />
      )}
      <PeriodPicker months={months} onChange={(months) => onSelect({ ...selection, months, routeId: undefined })} />
      {history?.failed ? <ReadError onRetry={() => setAttempt((n) => n + 1)} /> : !records ? (
        <p role="status" className="pt-5 text-sm text-muted">Cargando recorridos…</p>
      ) : records.length ? (
        <CardioHistory records={records} onOpen={onOpen} />
      ) : (
        <p className="pt-5 text-sm text-muted">
          {months ? 'No hay recorridos en este periodo.' : 'Todavía no tienes recorridos guardados para esta actividad.'}
        </p>
      )}
    </>
  )
}
