import { CalendarDays, ChartNoAxesColumn, House } from 'lucide-react'

export const destinations = {
  today: { name: 'Hoy', icon: House },
  calendar: { name: 'Calendario', icon: CalendarDays },
  progress: { name: 'Progreso', icon: ChartNoAxesColumn },
}

export type Destination = keyof typeof destinations

interface NavigationProps {
  active: Destination
  onNavigate: (destination: Destination) => void
}

export function BottomNavigation({ active, onNavigate }: NavigationProps) {
  return (
    <nav aria-label="Principal" className="bottom-nav fixed inset-x-0 bottom-0 border-t border-divider">
      <div className="page-width grid grid-cols-3">
        {(Object.keys(destinations) as Destination[]).map((id) => {
          const { name, icon: Icon } = destinations[id]
          return (
            <button key={id} type="button" aria-current={active === id ? 'page' : undefined}
              className="nav-item" onClick={() => onNavigate(id)}>
              <Icon aria-hidden="true" size={22} strokeWidth={active === id ? 2.25 : 2} />
              {name}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
