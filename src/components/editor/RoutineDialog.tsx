import { CalendarDays, CalendarSync, Repeat2, RotateCcw, type LucideIcon } from 'lucide-react'
import type { SaveScope } from '../../db/workoutSessions'
import { Dialog } from '../Dialog'

export type RestoreSource = 'usual' | 'original'

interface Option {
  icon: LucideIcon
  title: string
  description: string
  note?: string
  onClick: () => void
}

interface OptionsProps {
  title: string
  options: Option[]
  busy?: boolean
  onClose: () => void
}

function Options({ title, options, busy, onClose }: OptionsProps) {
  return (
    <Dialog title={title} busy={busy} onClose={onClose}>
      <div className="divide-y divide-divider">
        {options.map(({ icon: Icon, title, description, note, onClick }) => (
          <button
            key={title}
            className="flex w-full items-start gap-3 rounded-lg py-3.5 text-left hover:bg-divider"
            disabled={busy}
            onClick={onClick}
          >
            <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
            <span className="flex flex-col gap-1">
              <span className="text-[0.9375rem] font-medium">{title}</span>
              <span className="text-sm text-muted">{description}</span>
              {note && <span className="mt-1 text-sm">{note}</span>}
            </span>
          </button>
        ))}
      </div>
      <button className="action-cancel w-full" disabled={busy} onClick={onClose}>Cancelar</button>
    </Dialog>
  )
}

interface SaveScopeDialogProps {
  selected: Date
  nextEffectiveFrom?: string
  recovering: boolean
  saving: boolean
  onSave: (scope: SaveScope) => void
  onClose: () => void
}

export function SaveScopeDialog({
  selected, nextEffectiveFrom, recovering, saving, onSave, onClose,
}: SaveScopeDialogProps) {
  const weekday = selected.toLocaleDateString('es-ES', { weekday: 'long' })
  const next = nextEffectiveFrom && new Date(`${nextEffectiveFrom}T12:00:00`)
    .toLocaleDateString('es-ES', { dateStyle: 'long' })

  return (
    <Options
      title="¿Dónde aplicar los cambios?"
      busy={saving}
      onClose={onClose}
      options={[
        {
          icon: CalendarDays,
          title: 'Solo esta fecha',
          description: 'Los demás entrenamientos se mantendrán iguales.',
          note: recovering ? 'Si no hay marcas, esta fecha volverá a seguir la rutina semanal.' : undefined,
          onClick: () => onSave(recovering ? 'follow' : 'date'),
        },
        {
          icon: Repeat2,
          title: `Este ${weekday} y los siguientes`,
          description: 'Actualiza tu rutina semanal a partir de esta fecha.',
          note: next ? `Desde el ${next} se mantendrá la rutina ya programada.` : undefined,
          onClick: () => onSave('weekly'),
        },
      ]}
    />
  )
}

interface RestoreDialogProps {
  onRestore: (source: RestoreSource) => void
  onClose: () => void
}

export function RestoreDialog({ onRestore, onClose }: RestoreDialogProps) {
  return (
    <Options
      title="Opciones de rutina"
      onClose={onClose}
      options={[
        {
          icon: CalendarSync,
          title: 'Recuperar rutina habitual',
          description: 'Usa la rutina semanal vigente para esta fecha.',
          onClick: () => onRestore('usual'),
        },
        {
          icon: RotateCcw,
          title: 'Restaurar rutina original',
          description: 'Usa los ejercicios predeterminados de Pewter Fit para este día.',
          onClick: () => onRestore('original'),
        },
      ]}
    />
  )
}
