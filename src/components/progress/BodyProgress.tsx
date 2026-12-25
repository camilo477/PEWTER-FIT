import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { deleteBodyMeasurement, readBodyProgress, type BodyMeasurement } from '../../db/body'
import { useLocalQuery } from '../../hooks/useLocalQuery'
import { BodyForm, type BodyAction } from './BodyForm'
import { measurementDate, MeasurementHistory } from './MeasurementHistory'
import { ProgressChart } from './ProgressChart'
import { PeriodPicker, periodStart, ReadError, type Period } from './ProgressControls'

const metrics = [
  { key: 'weightKg', label: 'Peso', unit: 'kg' },
  { key: 'waistCm', label: 'Cintura', unit: 'cm' },
] as const

export interface BodySelection {
  metric?: typeof metrics[number]['key']
  months: Period
}

interface BodyProps {
  today: string
  selection: BodySelection
  onSelect: (selection: BodySelection) => void
}

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 10, useGrouping: false })
const change = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 10, signDisplay: 'exceptZero' })

function measurementText(item: BodyMeasurement) {
  return metrics.flatMap(({ key, unit }) => {
    const value = item[key]
    return value === undefined ? [] : [`${number.format(value)} ${unit}`]
  }).join(' · ')
}

function bodySeries(measurements: BodyMeasurement[]) {
  return metrics.map(({ key, label, unit }) => ({
    key, label, unit,
    points: measurements.flatMap((item) => {
      const value = item[key]
      return value === undefined ? [] : [{
        id: item.date, date: item.date, value, result: `${number.format(value)} ${unit}`, caption: label,
      }]
    }),
  }))
}

function Summary({ series }: { series: ReturnType<typeof bodySeries> }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 text-[0.8125rem] text-muted tabular-nums">
      {series.map(({ key, label, unit, points }) => {
        const [latest, previous] = points
        return (
          <div key={key} className="space-y-1 wrap-anywhere">
            <dt className="text-sm font-medium">{label}</dt>
            {latest ? (
              <>
                <dd className="text-xl font-semibold tracking-tight text-primary">{latest.result}</dd>
                <dd><time dateTime={latest.date}>{measurementDate(latest.date)}</time></dd>
                {previous && (
                  <dd>{change.format(latest.value - previous.value)} {unit} {points.length === 2 ? 'desde el inicio' : 'vs. anterior'}</dd>
                )}
                {points.length > 2 && (
                  <dd>{change.format(latest.value - points.at(-1)!.value)} {unit} desde el inicio</dd>
                )}
              </>
            ) : <dd>Sin registrar</dd>}
          </div>
        )
      })}
    </dl>
  )
}

export function BodyProgress({ today, selection, onSelect }: BodyProps) {
  const [attempt, setAttempt] = useState(0)
  const [dialog, setDialog] = useState<BodyAction>()
  const history = useLocalQuery(today, readBodyProgress, attempt)
  if (history?.failed) return <ReadError onRetry={() => setAttempt((n) => n + 1)} />
  if (!history?.data) return <p role="status" className="pt-3 text-sm text-muted">Cargando mediciones…</p>

  const { heightCm, measurements } = history.data
  const start = periodStart(today, selection.months)
  const visible = measurements.filter(({ date }) => date >= start)
  const series = bodySeries(measurements)
  const active = series.find(({ key }) => key === selection.metric) ?? series.find(({ points }) => points.length)
  const data = active?.points.filter(({ date }) => date >= start) ?? []

  return (
    <>
      <div className="flex items-center justify-between gap-2 text-sm font-medium">
        <button type="button" aria-haspopup="dialog" onClick={() => setDialog('height')}
          className="flex min-h-11 items-center gap-1.5 text-muted tabular-nums wrap-anywhere">
          {heightCm ? `Altura · ${number.format(heightCm)} cm` : 'Añadir altura'}
          <Pencil size={14} className="shrink-0" aria-hidden="true" />
        </button>
        <button type="button" aria-haspopup="dialog" onClick={() => setDialog('new')}
          className="flex min-h-11 shrink-0 items-center gap-1 text-accent">
          <Plus size={16} aria-hidden="true" /> Registrar medición
        </button>
      </div>
      {measurements.length && active ? (
        <>
          <Summary series={series} />
          <div className="mt-4 flex items-center justify-between">
            <h3 className="text-base font-semibold tracking-tight">Evolución</h3>
            <div role="group" aria-label="Medición" className="-mr-2 flex gap-2 text-sm font-medium">
              {metrics.map(({ key, label }) => (
                <button key={key} type="button" aria-pressed={active.key === key}
                  className="min-h-11 px-2 text-muted aria-pressed:text-accent"
                  onClick={() => onSelect({ ...selection, metric: key })}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {data.length > 1 ? (
            <ProgressChart key={active.key} label={active.label} unit={active.unit} data={data} />
          ) : visible.length > 0 && (
            <p className="py-2 text-sm text-muted">{data.length
              ? 'La gráfica aparecerá con dos mediciones en el periodo.'
              : `No hay mediciones de ${active.label.toLowerCase()} en este periodo.`}</p>
          )}
          <PeriodPicker months={selection.months} onChange={(months) => onSelect({ ...selection, months })} />
          <MeasurementHistory measurements={visible} format={measurementText}
            onEdit={setDialog} onDelete={deleteBodyMeasurement} />
        </>
      ) : (
        <p className="mt-2 text-sm/6 text-muted">Todavía no has registrado tu peso ni tu cintura.</p>
      )}
      {dialog && <BodyForm action={dialog} today={today} measurements={measurements} heightCm={heightCm}
        onClose={() => setDialog(undefined)} />}
    </>
  )
}
