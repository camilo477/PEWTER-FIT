import {
  CalendarClock, CalendarDays, CalendarSync, Copy, Moon, Pencil, Plus, Repeat2, RotateCcw, type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { SaveScope } from '../../db/workoutSessions'
import { addDays, dateId, localDate } from '../../localDate'
import { Dialog } from '../Dialog'

export type RestoreSource = 'usual' | 'original'
export type RoutineAction = RestoreSource | 'info' | 'copy' | 'rest'

interface ConfirmationProps {
  title: string
  children?: ReactNode
  confirm: string
  cancel?: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function Confirmation({
  title, children, confirm, cancel = 'Cancelar', busy, onConfirm, onClose,
}: ConfirmationProps) {
  return (
    <Dialog title={title} busy={busy} onClose={onClose}>
      {children}
      <div className="flex gap-3">
        <button className="action-cancel flex-auto px-2" disabled={busy} onClick={onClose}>{cancel}</button>
        <button className="action-confirm flex-auto px-2" disabled={busy} onClick={onConfirm}>{confirm}</button>
      </div>
    </Dialog>
  )
}

interface Option {
  icon: LucideIcon
  title: string
  description?: string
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
            className="flex w-full items-start gap-3 py-3.5 text-left hover:bg-divider"
            disabled={busy}
            onClick={onClick}
          >
            <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
            <span className="flex flex-col gap-1">
              <span className="text-[0.9375rem] font-medium">{title}</span>
              {description && <span className="text-sm text-muted">{description}</span>}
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
  restWithProgress: boolean
  saving: boolean
  onSave: (scope: SaveScope) => void
  onClose: () => void
}

export function SaveScopeDialog({
  selected, nextEffectiveFrom, recovering, restWithProgress, saving, onSave, onClose,
}: SaveScopeDialogProps) {
  const weekday = selected.toLocaleDateString('es-ES', { weekday: 'long' })
  const next = nextEffectiveFrom && localDate(nextEffectiveFrom)
    .toLocaleDateString('es-ES', { dateStyle: 'long' })
  const nextWeek = addDays(selected, 7)
  const scheduled = next ? `Desde el ${next} se mantendrá la rutina ya programada.` : undefined
  const later: Option[] = []
  if (restWithProgress && nextEffectiveFrom !== dateId(nextWeek)) {
    later.push({
      icon: CalendarClock,
      title: 'Desde la próxima semana',
      description: `Conserva esta sesión y sus marcas. El descanso empieza el ${nextWeek.toLocaleDateString('es-ES', { dateStyle: 'long' })}.`,
      note: scheduled,
      onClick: () => onSave('nextWeek'),
    })
  }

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
          note: recovering ? 'Si no hay progreso registrado, esta fecha volverá a seguir la rutina semanal.' : undefined,
          onClick: () => onSave(recovering ? 'follow' : 'date'),
        },
        {
          icon: Repeat2,
          title: `Este ${weekday} y los siguientes`,
          description: 'Actualiza tu rutina semanal a partir de esta fecha.',
          note: scheduled,
          onClick: () => onSave('weekly'),
        },
        ...later,
      ]}
    />
  )
}

interface RoutineOptionsProps {
  isRest: boolean
  onSelect: (action: RoutineAction) => void
  onClose: () => void
}

export function RoutineOptions({ isRest, onSelect, onClose }: RoutineOptionsProps) {
  return (
    <Options
      title="Opciones de rutina"
      onClose={onClose}
      options={[
        {
          icon: isRest ? Plus : Pencil,
          title: isRest ? 'Crear entrenamiento' : 'Editar información',
          onClick: () => onSelect('info'),
        },
        {
          icon: Copy,
          title: 'Copiar entrenamiento de otro día',
          onClick: () => onSelect('copy'),
        },
        ...(isRest ? [] : [{
          icon: Moon,
          title: 'Convertir en descanso',
          onClick: () => onSelect('rest'),
        }]),
        {
          icon: CalendarSync,
          title: 'Recuperar rutina habitual',
          description: 'Usa la rutina semanal vigente para esta fecha.',
          onClick: () => onSelect('usual'),
        },
        {
          icon: RotateCcw,
          title: 'Restaurar rutina original',
          description: 'Usa la planificación original de Pewter Fit para este día.',
          onClick: () => onSelect('original'),
        },
      ]}
    />
  )
}
