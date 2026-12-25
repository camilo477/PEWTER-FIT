import { CalendarDays, ChartNoAxesColumn, House } from 'lucide-react'

interface NavigationProps {
  calendar: boolean
  onToday: () => void
  onCalendar: () => void
}

export function BottomNavigation({ calendar, onToday, onCalendar }: NavigationProps) {
  return (
    <nav aria-label="Principal" className="bottom-nav fixed inset-x-0 bottom-0 border-t border-divider">
      <div className="page-width grid grid-cols-3">
        <button type="button" aria-current={!calendar ? 'page' : undefined} className="nav-item" onClick={onToday}>
          <House aria-hidden="true" size={22} strokeWidth={2.25} />
          Hoy
        </button>
        <button type="button" aria-current={calendar ? 'page' : undefined} className="nav-item" onClick={onCalendar}>
          <CalendarDays aria-hidden="true" size={22} />
          Calendario
        </button>
        <button type="button" disabled className="nav-item">
          <ChartNoAxesColumn aria-hidden="true" size={22} />
          Progreso
        </button>
      </div>
    </nav>
  )
}
