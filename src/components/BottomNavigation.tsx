import { CalendarDays, ChartNoAxesColumn, House } from 'lucide-react'

export function BottomNavigation({ onToday }: { onToday: () => void }) {
  return (
    <nav aria-label="Principal" className="bottom-nav fixed inset-x-0 bottom-0 border-t border-divider">
      <div className="page-width grid grid-cols-3">
        <a href="#hoy" aria-current="page" className="nav-item text-accent" onClick={onToday}>
          <House aria-hidden="true" size={22} strokeWidth={2.25} />
          Hoy
        </a>
        <button type="button" disabled className="nav-item">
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
