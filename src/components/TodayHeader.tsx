import { ChevronLeft, ChevronRight, Settings } from 'lucide-react'
import { addDays, dateId, formatDate } from '../localDate'

const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

interface TodayHeaderProps {
  today: string
  selected: Date
  onSelect: (id: string) => void
  onSettings: () => void
}

export function TodayHeader({ today, selected, onSelect, onSettings }: TodayHeaderProps) {
  const selectedId = dateId(selected)
  const daysSinceMonday = (selected.getDay() + 6) % 7

  return (
    <header className="border-b border-divider pb-5">
      <div className="flex items-center justify-between">
        <p className="text-2xl font-bold tracking-[-0.045em]">
          Pewter <span className="text-accent">Fit</span>
        </p>
        <div className="-my-1.5 -mr-2 flex items-center text-muted">
          {selectedId !== today && (
            <button
              type="button"
              className="size-11 rounded-xl text-sm font-medium text-accent"
              onClick={() => onSelect(today)}
            >
              Hoy
            </button>
          )}
          <button
            type="button"
            aria-label="Semana anterior"
            className="grid size-11 place-items-center rounded-xl hover:text-primary"
            onClick={() => onSelect(dateId(addDays(selected, -7)))}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Semana siguiente"
            className="grid size-11 place-items-center rounded-xl hover:text-primary"
            onClick={() => onSelect(dateId(addDays(selected, 7)))}
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <button type="button" className="icon-button" aria-label="Configuración" aria-haspopup="dialog"
            onClick={onSettings}>
            <Settings size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <time dateTime={selectedId} className="mt-1 block text-sm text-muted" aria-live="polite">
        {formatDate(selected)}
      </time>
      <ol aria-label="Días de la semana" className="mt-5 flex justify-between">
        {labels.map((label, index) => {
          const day = addDays(selected, index - daysSinceMonday)
          const id = dateId(day)
          return (
            <li key={id} className="w-[clamp(2.75rem,13%,3.25rem)]">
              <button
                type="button"
                aria-label={formatDate(day)}
                aria-current={id === today ? 'date' : undefined}
                aria-pressed={id === selectedId}
                onClick={() => onSelect(id)}
                className="weekday flex w-full flex-col items-center justify-center gap-1 rounded-2xl"
              >
                <span className="text-[0.8125rem] font-medium">{label}</span>
                <span className="text-lg/6 font-semibold tabular-nums">{day.getDate()}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </header>
  )
}
