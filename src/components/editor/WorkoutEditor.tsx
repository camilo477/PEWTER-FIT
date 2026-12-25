import { useEffect, useState } from 'react'
import { Ellipsis, Pencil, Plus } from 'lucide-react'
import { saveWorkoutSession, type SaveScope } from '../../db/workoutSessions'
import { categories, fieldsFor } from '../../editor/exerciseForm'
import { applyExercise, draftError, removeExercise, replaceGroup } from '../../editor/workoutDraft'
import { formatDate } from '../../localDate'
import type { Category, Exercise, ExerciseGroup, WeeklyPlan, Workout } from '../../types/workout'
import { Dialog } from '../Dialog'
import { EditorGroup } from './EditorGroup'
import { ExerciseForm } from './ExerciseForm'
import { RestoreDialog, SaveScopeDialog, type RestoreSource } from './RoutineDialog'

type EditorDialog =
  | { type: 'form'; category: Category; exercise?: Exercise }
  | { type: 'remove'; exercise: Exercise }
  | { type: 'discard' }
  | { type: 'scope' }
  | { type: 'options' }
  | { type: 'restore'; source: RestoreSource }

interface WorkoutEditorProps {
  date: string
  workout: Workout
  plan?: WeeklyPlan
  retryRead: () => void
  onClose: () => void
}

function editableValues(groups: ExerciseGroup[]) {
  return JSON.stringify(groups.flatMap((group) =>
    group.exercises.map((exercise) => [exercise.id, fieldsFor(group.id, exercise)]),
  ))
}

export function WorkoutEditor({ date, workout, plan, retryRead, onClose }: WorkoutEditorProps) {
  const selected = new Date(`${date}T12:00:00`)
  const [groups, setGroups] = useState(() => structuredClone(workout.groups))
  const [recovering, setRecovering] = useState(false)
  const [dialog, setDialog] = useState<EditorDialog>()
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const dirty = recovering || editableValues(groups) !== editableValues(workout.groups)
  const missing = categories.find((id) => !groups.some((group) => group.id === id))
  const error = draftError(groups)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function closeDialog() {
    setDialog(undefined)
  }

  function updateDraft(next: ExerciseGroup[], follow = false) {
    setGroups(next)
    setRecovering(follow)
    setSaveFailed(false)
  }

  function restore(source: RestoreSource) {
    if (!plan) return
    updateDraft(structuredClone(plan[source].groups), source === 'usual')
    closeDialog()
  }

  async function save(scope: SaveScope) {
    if (saving || error || !plan) return
    setSaving(true)
    setSaveFailed(false)
    try {
      await saveWorkoutSession(date, { ...workout, groups }, scope)
      onClose()
    } catch {
      closeDialog()
      setSaveFailed(true)
      setSaving(false)
    }
  }

  return (
    <main className="page-width">
      <header className="border-b border-divider pb-5">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <Pencil size={16} aria-hidden="true" className="text-accent" />
          <span className="font-medium">Editando</span>
          <button
            type="button"
            aria-label="Opciones de rutina"
            aria-haspopup="dialog"
            className="icon-button -my-3 -mr-2 ml-auto text-muted"
            disabled={saving || !plan}
            onClick={() => setDialog({ type: 'options' })}
          >
            <Ellipsis size={18} aria-hidden="true" />
          </button>
        </div>
        <h1 className="text-[1.75rem]/9 font-bold tracking-[-0.035em]">{workout.name}</h1>
        <time dateTime={date} className="mt-1 block text-sm text-muted">
          {formatDate(selected)}
        </time>
      </header>
      <fieldset disabled={saving} className="mt-5 min-w-0 space-y-6 pb-7">
        {groups.map((group) => (
          <EditorGroup
            key={group.id}
            group={group}
            onAdd={() => setDialog({ type: 'form', category: group.id })}
            onEdit={(exercise) => setDialog({ type: 'form', category: group.id, exercise })}
            onRemove={(exercise) => setDialog({ type: 'remove', exercise })}
            onReorder={(items) => updateDraft(replaceGroup(groups, group.id, items))}
          />
        ))}
        {missing && (
          <button
            type="button"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-primary"
            onClick={() => setDialog({ type: 'form', category: missing })}
          >
            <Plus size={18} aria-hidden="true" />
            {groups.length ? 'Agregar en otra categoría' : 'Agregar ejercicio'}
          </button>
        )}
      </fieldset>
      {!plan ? (
        <div role="alert" className="sticky bottom-(--nav-space) flex items-center justify-between bg-canvas text-sm">
          No se pudo consultar la rutina semanal.
          <button className="min-h-11 text-accent" onClick={retryRead}>Reintentar</button>
        </div>
      ) : (error || saveFailed) && (
        <p role="alert" className="sticky bottom-(--nav-space) bg-canvas py-3 text-center text-sm text-accent">
          {error ?? 'No se pudo guardar. Tu borrador sigue aquí. Inténtalo de nuevo.'}
        </p>
      )}
      <footer className="bottom-nav fixed inset-x-0 bottom-0 border-t border-divider">
        <div className="page-width flex min-h-(--nav-height) items-center gap-3">
          <button
            className="action-cancel"
            disabled={saving}
            onClick={() => dirty ? setDialog({ type: 'discard' }) : onClose()}
          >
            Cancelar
          </button>
          <button
            className="action-confirm"
            aria-haspopup="dialog"
            disabled={saving || !!error || !plan}
            onClick={() => setDialog({ type: 'scope' })}
          >
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </footer>
      {dialog?.type === 'scope' && plan && (
        <SaveScopeDialog
          selected={selected}
          nextEffectiveFrom={plan.nextEffectiveFrom}
          recovering={recovering}
          saving={saving}
          onSave={save}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'options' && plan && (
        <RestoreDialog
          onRestore={(source) => dirty ? setDialog({ type: 'restore', source }) : restore(source)}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'restore' && plan && (
        <Dialog title="¿Reemplazar el borrador?" onClose={closeDialog}>
          <p className="text-sm text-muted">
            Se perderán los cambios pendientes. Podrás revisar la rutina
            {dialog.source === 'usual' ? ' habitual' : ' original'} antes de guardarla.
          </p>
          <div className="flex gap-3">
            <button className="action-cancel" onClick={closeDialog}>Cancelar</button>
            <button className="action-confirm" onClick={() => restore(dialog.source)}>Reemplazar</button>
          </div>
        </Dialog>
      )}
      {dialog?.type === 'form' && (
        <ExerciseForm
          category={dialog.category}
          exercise={dialog.exercise}
          onClose={closeDialog}
          onApply={(next) => {
            updateDraft(applyExercise(groups, next, dialog.exercise))
            closeDialog()
          }}
        />
      )}
      {dialog?.type === 'remove' && (
        <Dialog title={`¿Quitar ${dialog.exercise.name} de este entrenamiento?`} onClose={closeDialog}>
          <div className="flex gap-3">
            <button className="action-cancel" onClick={closeDialog}>Cancelar</button>
            <button
              className="action-confirm"
              onClick={() => {
                updateDraft(removeExercise(groups, dialog.exercise))
                closeDialog()
              }}
            >
              Quitar ejercicio
            </button>
          </div>
        </Dialog>
      )}
      {dialog?.type === 'discard' && (
        <Dialog title="¿Descartar los cambios?" onClose={closeDialog}>
          <div className="flex gap-3">
            <button className="action-cancel" onClick={closeDialog}>Seguir editando</button>
            <button className="action-confirm" onClick={onClose}>Descartar</button>
          </div>
        </Dialog>
      )}
    </main>
  )
}
