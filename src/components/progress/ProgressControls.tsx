import { moveMonth } from '../../calendar'

const periods = [
  { months: 1, label: '1 mes' },
  { months: 3, label: '3 meses' },
  { months: 6, label: '6 meses' },
  { months: 12, label: '1 año' },
  { months: 0, label: 'Todo' },
] as const

export type Period = typeof periods[number]['months']

export function periodStart(today: string, months: Period) {
  return months ? moveMonth(today, -months) : ''
}

export function PeriodPicker({ months, onChange }: { months: Period; onChange: (months: Period) => void }) {
  return (
    <div role="group" aria-label="Periodo" className="mt-4 flex justify-between rounded-xl bg-surface p-1">
      {periods.map((period) => (
        <button key={period.months} type="button" aria-pressed={months === period.months}
          className="min-h-11 grow rounded-lg text-[0.8125rem] font-medium text-muted aria-pressed:bg-accent-dark aria-pressed:text-accent"
          onClick={() => onChange(period.months)}>
          {period.label}
        </button>
      ))}
    </div>
  )
}

export function ReadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-2 py-3 text-sm">
      No se pudo cargar el progreso.
      <button className="min-h-11 font-medium text-accent" onClick={onRetry}>Reintentar</button>
    </div>
  )
}
