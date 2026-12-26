import { useEffect, useState } from 'react'
import { Navigation, Pencil } from 'lucide-react'
import { initialActivity, type Activity, type CardioRecord } from '../../cardio'
import { pinCardioSession } from '../../db/cardio'
import { saveWorkoutSession, WorkoutChangeError } from '../../db/workoutSessions'
import { wednesdaySwap } from '../../data/workoutModes'
import { useExercisePanel } from '../../hooks/useExercisePanel'
import { nativeCardio, type Access, type NativeRoute } from '../../nativeCardio'
import type { Exercise, Workout } from '../../types/workout'
import { Dialog } from '../Dialog'
import { ActivityChoice, CardioForm, RouteMetrics } from './CardioForm'
import { useTracking } from './CardioProvider'

interface CardioPanelProps {
  date: string
  exercise: Exercise
  records: CardioRecord[]
  wednesday?: Workout
}

export function CardioPanel({ date, exercise, records, wednesday }: CardioPanelProps) {
  const panel = useExercisePanel()
  const { route, access, show } = useTracking()
  const [activity, setActivity] = useState(() => initialActivity(exercise))
  const [form, setForm] = useState<CardioRecord | 'new'>()
  const [error, setError] = useState('')
  const swap = wednesday && !records.length && !route && wednesdaySwap(exercise)
  const current = route?.date === date && route.exerciseId === exercise.id && route.status !== 'pending'

  async function changeCardio() {
    if (!wednesday) return
    try {
      const result = await saveWorkoutSession(date, wednesday, 'date', { swapCardio: exercise.id })
      if (result) setError('Ya hay resultados. Se conservó el ejercicio original.')
    } catch (cause) {
      setError(cause instanceof WorkoutChangeError ? cause.message : 'No se pudo cambiar el cardio.')
    }
  }

  return (
    <div ref={panel} id={`sets-${exercise.id}`} className="space-y-3 border-t border-divider py-3 text-sm">
      {swap && <button type="button" className="min-h-11 w-full font-medium text-accent" onClick={changeCardio}>
        Usar «{swap.name}» esta fecha
      </button>}
      {error && <p role="alert" className="text-accent">{error}</p>}
      {records.map((record, index) => (
        <div key={record.id} className="pb-1">
          <div className="flex items-center justify-between font-medium">
            {record.activityType === 'walking' ? 'Caminata' : 'Trote'}
            <button type="button" className="icon-button -mr-2 text-muted"
              aria-label={`Corregir recorrido ${index + 1}`} onClick={() => setForm(record)}>
              <Pencil size={16} aria-hidden="true" />
            </button>
          </div>
          <RouteMetrics {...record} />
        </div>
      ))}
      {current && access ? (
        <ActiveRoute route={route} access={access} />
      ) : (
        <>
          {nativeCardio && (!route ? (
            <StartRoute date={date} exerciseId={exercise.id} activity={activity} onChange={setActivity} />
          ) : (
            <button type="button" className="min-h-11 w-full font-medium text-accent" onClick={show}>
              {route.status === 'pending' ? 'Revisar recorrido finalizado' : 'Volver al recorrido'}
            </button>
          ))}
          <button type="button" className="min-h-11 w-full font-medium text-primary" onClick={() => setForm('new')}>
            Registrar manualmente
          </button>
        </>
      )}
      {form && (
        <CardioForm date={date} exerciseId={exercise.id} activity={activity} record={form === 'new' ? undefined : form}
          onClose={() => setForm(undefined)} onSaved={() => setForm(undefined)} />
      )}
    </div>
  )
}

interface StartProps {
  date: string
  exerciseId: string
  activity: Activity
  onChange: (value: Activity) => void
}

const explanations = {
  prompt: 'Pewter Fit necesita tu ubicación para medir la distancia y el ritmo durante el recorrido.',
  denied: 'Sin permiso de ubicación puedes registrar el recorrido manualmente o volver a solicitarlo.',
  blocked: 'Activa la ubicación precisa en los ajustes de la aplicación o registra el recorrido manualmente.',
  approximate: 'La ubicación aproximada puede ser insuficiente para recorridos cortos. Activa la ubicación precisa o registra el recorrido manualmente.',
}

function StartRoute({ date, exerciseId, activity, onChange }: StartProps) {
  const { refresh } = useTracking()
  const [access, setAccess] = useState<Access>()
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  async function start(request = false) {
    if (busy || !nativeCardio) return
    setBusy(true)
    setFailed(false)
    try {
      const permission = request ? await nativeCardio.requestAccess() : await nativeCardio.getAccess()
      if (permission.location !== 'precise' || !permission.gps || permission.askNotifications) {
        setAccess(permission)
        return
      }
      setAccess(undefined)
      await pinCardioSession(date, exerciseId)
      await nativeCardio.startTracking({ date, exerciseId, activityType: activity })
      refresh()
    } catch {
      setAccess(undefined)
      setFailed(true)
      refresh()
    } finally {
      setBusy(false)
    }
  }

  const location = access?.location
  const gpsOff = location === 'precise' && !access?.gps
  const settings = gpsOff || location === 'blocked' || location === 'approximate'

  return (
    <>
      <ActivityChoice value={activity} onChange={onChange} />
      <button type="button" className="action-confirm flex w-full items-center justify-center gap-2"
        disabled={busy} onClick={() => void start()}>
        <Navigation size={16} aria-hidden="true" /> Iniciar recorrido
      </button>
      {failed && <p role="alert" className="text-accent">No se pudo iniciar el recorrido. Revisa los permisos e inténtalo de nuevo.</p>}
      {location && (
        <Dialog title="Iniciar recorrido" busy={busy} onClose={() => setAccess(undefined)}>
          <p className="text-sm text-muted">
            {location !== 'precise' ? explanations[location] : gpsOff
              ? 'Activa la ubicación del dispositivo para usar el GPS o registra el recorrido manualmente.'
              : 'Las notificaciones permiten pausar o finalizar el recorrido sin abrir la aplicación.'}
          </p>
          <div className="flex gap-2">
            <button className="action-cancel" disabled={busy} onClick={() => setAccess(undefined)}>Cancelar</button>
            <button className="action-confirm" disabled={busy} onClick={() => {
              if (!settings) return void start(true)
              setAccess(undefined)
              void nativeCardio?.openSettings({ gps: gpsOff }).catch(() => setFailed(true))
            }}>{settings ? 'Abrir ajustes' : location === 'denied' ? 'Reintentar' : 'Continuar'}</button>
          </div>
        </Dialog>
      )}
    </>
  )
}

function ActiveRoute({ route, access }: { route: NativeRoute; access: Access }) {
  const { refresh } = useTracking()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [signalFound, setSignalFound] = useState(false)
  const running = route.status === 'running'
  useEffect(() => {
    setSignalFound(route.signal)
    const timeout = window.setTimeout(() => setSignalFound(false), 3000)
    return () => window.clearTimeout(timeout)
  }, [route.signal])

  async function control(action: 'pause' | 'resume' | 'finish') {
    if (busy || !nativeCardio) return
    setBusy(true)
    setFailed(false)
    try {
      await nativeCardio.control({ id: route.id, action })
    } catch {
      setFailed(true)
    } finally {
      refresh()
      setBusy(false)
    }
  }

  return (
    <>
      <p role="status" className="font-medium text-accent">
        {!running ? 'En pausa' : !route.signal ? 'Buscando señal GPS…' : signalFound ? 'GPS disponible'
          : route.activityType === 'walking' ? 'Caminando' : 'Trotando'}
      </p>
      <RouteMetrics {...route} />
      {(!access.gps || !access.notifications) && (
        <div className="flex items-center justify-between gap-2 text-muted">
          {!access.gps ? 'La ubicación está desactivada.' : 'Las notificaciones están desactivadas. Usa estos controles.'}
          <button type="button" className="min-h-11 text-accent"
            onClick={() => void nativeCardio?.openSettings({ gps: !access.gps }).catch(() => setFailed(true))}>Ajustes</button>
        </div>
      )}
      {failed && <p role="alert" className="text-accent">No se pudo aplicar el cambio. Comprueba la ubicación e inténtalo de nuevo.</p>}
      <div className="flex gap-2">
        <button type="button" className="action-cancel" disabled={busy}
          aria-label={running ? 'Pausar recorrido' : 'Reanudar recorrido'}
          onClick={() => void control(running ? 'pause' : 'resume')}>{running ? 'Pausar' : 'Reanudar'}</button>
        <button type="button" className="action-confirm" disabled={busy} onClick={() => void control('finish')}>Finalizar recorrido</button>
      </div>
    </>
  )
}
