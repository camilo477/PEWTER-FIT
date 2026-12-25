import { useEffect, useState, type Ref } from 'react'
import { Ellipsis, Pencil, Plus } from 'lucide-react'
import { includesCardio, type CardioRecord } from '../../cardio'
import { nativeCardio } from '../../nativeCardio'
import { saveWorkoutSession, type SaveScope } from '../../db/workoutSessions'
import { categories } from '../../editor/exerciseForm'
import { applyExercise, draftError, editableValues, removeExercise, replaceGroup, restDay } from '../../editor/workoutDraft'
import { workoutDetails } from '../../exercises'
import { addDays, dateId, formatDate, localDate } from '../../localDate'
import type { ExercisePerformance, ProgressLoss } from '../../types/performance'
import type { Category, Exercise, ExerciseGroup, WeeklyPlan, Workout } from '../../types/workout'
import { EditorGroup } from './EditorGroup'
import { ExerciseForm } from './ExerciseForm'
import { CopyWorkoutDialog } from './CopyWorkoutDialog'
import { WorkoutInfoDialog } from './WorkoutInfoDialog'
import { Confirmation, RoutineOptions, SaveScopeDialog, type RestoreSource, type RoutineAction } from './RoutineDialog'

type EditorDialog =
  | { type: 'form'; category: Category; exercise?: Exercise }
  | { type: 'remove'; exercise: Exercise }
  | { type: 'discard' }
  | { type: 'scope' }
  | { type: 'options' }
  | { type: 'restore'; source: RestoreSource }
  | { type: 'info' | 'copy' | 'rest' }
  | { type: 'loss'; scope: SaveScope; lost: ProgressLoss }

interface WorkoutEditorProps {
  cancelRef: Ref<HTMLButtonElement>
  date: string
  workout: Workout
  completed: ReadonlySet<string>
  records: ExercisePerformance[]
  cardio: CardioRecord[]
  hasStopwatch: boolean
  plan?: WeeklyPlan
  retryRead: () => void
  onClose: () => void
}

export function WorkoutEditor({ date, workout, completed, records, cardio, hasStopwatch, plan, retryRead, onClose, cancelRef }: WorkoutEditorProps) {
  const selected = localDate(date)
  const [draft, setDraft] = useState(() => structuredClone(workout))
  const [copyVideoFrom, setCopyVideoFrom] = useState<string>()
  const [recovering, setRecovering] = useState(false)
  const [dialog, setDialog] = useState<EditorDialog | undefined>(workout.isRest ? { type: 'options' } : undefined)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string>()
  const { groups } = draft
  const details = workoutDetails(draft)
  const dirty = recovering || editableValues(draft) !== editableValues(workout)
  const hasProgress = completed.size > 0 || records.length > 0 || cardio.length > 0 || hasStopwatch
  const missing = !draft.isRest && categories.find((id) => !groups.some((group) => group.id === id))
  const error = draftError(draft)
  const cancelAction = workout.isRest && !dirty ? onClose : closeDialog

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

  function updateDraft(next: Workout) {
    setDraft(next)
    setRecovering(false)
    setSaveError(undefined)
    closeDialog()
  }

  function updateGroups(groups: ExerciseGroup[]) {
    updateDraft({ ...draft, groups })
  }

  function replaceDraft(next: Workout, videoFrom?: string) {
    setCopyVideoFrom(videoFrom)
    updateDraft(next)
    window.scrollTo(0, 0)
  }

  function restore(source: RestoreSource) {
    if (!plan) return
    replaceDraft(structuredClone(plan[source]))
    setRecovering(source === 'usual')
  }

  function chooseAction(action: RoutineAction) {
    if (action === 'original' || action === 'usual') {
      if (dirty) setDialog({ type: 'restore', source: action })
      else restore(action)
    } else {
      setDialog({ type: action })
    }
  }

  async function save(scope: SaveScope, confirmedLoss?: ProgressLoss) {
    if (saving || error || !plan) return
    setSaving(true)
    setSaveError(undefined)
    try {
      if (nativeCardio && scope !== 'nextWeek') {
        const { route } = await nativeCardio.getTrackingState()
        if (route?.date === date && !includesCardio(draft, route.exerciseId)) {
          closeDialog()
          setSaveError('Finaliza y revisa el recorrido antes de quitar su ejercicio.')
          setSaving(false)
          return
        }
        if (route?.date === date && scope === 'follow') scope = 'date'
      }
      const result = await saveWorkoutSession(date, draft, scope, { copyVideoFrom, confirmedLoss })
      if (result) {
        setDialog({ type: 'loss', scope, lost: result.lost })
        setSaving(false)
      } else {
        onClose()
      }
    } catch {
      closeDialog()
      setSaveError('No se pudo guardar. Tu borrador sigue aquí. Inténtalo de nuevo.')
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
        <h1 className="text-[1.75rem]/9 font-bold tracking-[-0.035em] wrap-anywhere">{draft.name}</h1>
        {details && <p className="mt-1 text-sm text-muted wrap-anywhere">{details}</p>}
        <time dateTime={date} className="mt-1 block text-sm text-muted">
          {formatDate(selected)}
        </time>
      </header>
      <fieldset hidden={draft.isRest} disabled={saving} className="mt-5 min-w-0 space-y-6 pb-7">
        {groups.map((group) => (
          <EditorGroup
            key={group.id}
            group={group}
            onAdd={() => setDialog({ type: 'form', category: group.id })}
            onEdit={(exercise) => setDialog({ type: 'form', category: group.id, exercise })}
            onRemove={(exercise) => setDialog({ type: 'remove', exercise })}
            onReorder={(items) => updateGroups(replaceGroup(groups, group.id, items))}
          />
        ))}
        {!groups.length && error && <p className="text-center text-sm text-muted">{error}</p>}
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
      ) : ((error && groups.length > 0) || saveError) && (
        <p role="alert" className="sticky bottom-(--nav-space) bg-canvas py-3 text-center text-sm text-accent">
          {error ?? saveError}
        </p>
      )}
      <footer className="bottom-nav fixed inset-x-0 bottom-0 border-t border-divider">
        <div className="page-width flex min-h-(--nav-height) items-center gap-3">
          <button
            ref={cancelRef}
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
          restWithProgress={draft.isRest && hasProgress}
          saving={saving}
          onSave={save}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'options' && plan && (
        <RoutineOptions isRest={draft.isRest} onSelect={chooseAction} onClose={cancelAction} />
      )}
      {dialog?.type === 'info' && (
        <WorkoutInfoDialog workout={draft} onApply={updateDraft} onClose={cancelAction} />
      )}
      {dialog?.type === 'copy' && (
        <CopyWorkoutDialog
          destination={date}
          workout={workout}
          completed={completed}
          records={records}
          cardio={cardio}
          replacing={dirty || !draft.isRest}
          onCopy={replaceDraft}
          onClose={cancelAction}
        />
      )}
      {dialog?.type === 'rest' && (
        <Confirmation
          title="¿Convertir este entrenamiento en descanso?"
          confirm="Convertir en descanso"
          onClose={closeDialog}
          onConfirm={() => replaceDraft(restDay(workout.weekday))}
        >
          <p className="text-sm text-muted">Esta fecha quedará sin ejercicios programados.</p>
          {dirty && <p className="text-sm">Se reemplazarán los cambios pendientes del borrador.</p>}
          {hasProgress && (
            <p className="text-sm">
              {hasStopwatch
                ? 'Guardar el descanso eliminará el tiempo, las marcas y las series de esta fecha.'
                : 'Guardar el descanso eliminará las marcas y las series de esta fecha.'}{' '}
              {cardio.length > 0 && 'También se quitarán los recorridos registrados. '}
              {plan?.nextEffectiveFrom === dateId(addDays(selected, 7))
                ? 'La próxima semana ya tiene un cambio programado.'
                : 'Para conservar el progreso, elige «Desde la próxima semana» al guardar.'}
            </p>
          )}
        </Confirmation>
      )}
      {dialog?.type === 'loss' && (
        <Confirmation
          title="¿Guardar y quitar progreso?"
          confirm="Guardar y quitar progreso"
          busy={saving}
          onClose={closeDialog}
          onConfirm={() => save(dialog.scope, dialog.lost)}
        >
          <div className="space-y-2 text-sm">
            <p>Se perderán los siguientes datos del {formatDate(selected).toLowerCase()}.</p>
            {dialog.lost.checks.length > 0 && (
              <p>{dialog.lost.checks.length === 1 ? '1 marca' : `${dialog.lost.checks.length} marcas`} de ejercicio.</p>
            )}
            {dialog.lost.sets.length > 0 && (
              <p>{dialog.lost.sets.length === 1 ? '1 serie' : `${dialog.lost.sets.length} series`} con sus valores registrados.</p>
            )}
            {dialog.lost.cardio.length > 0 && (
              <p>{dialog.lost.cardio.length === 1 ? '1 recorrido' : `${dialog.lost.cardio.length} recorridos`} con distancia y duración.</p>
            )}
            {dialog.lost.stopwatch && <p>El tiempo del cronómetro de este entrenamiento.</p>}
            <p className="text-muted">Las demás fechas conservarán su progreso.</p>
          </div>
        </Confirmation>
      )}
      {dialog?.type === 'restore' && plan && (
        <Confirmation
          title="¿Reemplazar el borrador?"
          confirm="Reemplazar"
          onClose={closeDialog}
          onConfirm={() => restore(dialog.source)}
        >
          <p className="text-sm text-muted">
            Se perderán los cambios pendientes. Podrás revisar la rutina
            {dialog.source === 'usual' ? ' habitual' : ' original'} antes de guardarla.
          </p>
        </Confirmation>
      )}
      {dialog?.type === 'form' && (
        <ExerciseForm
          category={dialog.category}
          exercise={dialog.exercise}
          onClose={closeDialog}
          onApply={(next) => updateGroups(applyExercise(groups, next, dialog.exercise))}
        />
      )}
      {dialog?.type === 'remove' && (
        <Confirmation
          title={`¿Quitar ${dialog.exercise.name} de este entrenamiento?`}
          confirm="Quitar ejercicio"
          onClose={closeDialog}
          onConfirm={() => updateGroups(removeExercise(groups, dialog.exercise))}
        />
      )}
      {dialog?.type === 'discard' && (
        <Confirmation
          title="¿Descartar los cambios?"
          confirm="Descartar"
          cancel="Seguir editando"
          onClose={closeDialog}
          onConfirm={onClose}
        />
      )}
    </main>
  )
}
