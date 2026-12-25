import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Footprints } from 'lucide-react'
import { saveCardio } from '../../db/cardio'
import { formatDate, localDate } from '../../localDate'
import { nativeCardio, type NativeRoute, type TrackingState } from '../../nativeCardio'
import { Dialog } from '../Dialog'
import { Confirmation } from '../editor/RoutineDialog'
import { CardioForm, RouteMetrics } from './CardioForm'

type Focus = Pick<NativeRoute, 'date' | 'exerciseId'>
const RouteFocus = createContext<Focus | undefined>(undefined)
const Tracking = createContext<TrackingState & { failed: boolean; refresh: () => void; show: () => void }>({
  failed: false, refresh: () => {}, show: () => {},
})

export function useRouteFocus() {
  return useContext(RouteFocus)
}

export function useTracking() {
  return useContext(Tracking)
}

interface ProviderProps {
  children: ReactNode
  onOpen: (date: string) => void
}

export function CardioProvider({ children, onOpen }: ProviderProps) {
  const [state, setState] = useState<TrackingState>({})
  const [focus, setFocus] = useState<Focus>()
  const [review, setReview] = useState(false)
  const [failed, setFailed] = useState(false)
  const generation = useRef(0)
  const requestedOpen = useRef(false)
  const last = useRef<NativeRoute>(undefined)
  const open = useRef(onOpen)
  useEffect(() => { open.current = onOpen }, [onOpen])

  const show = useCallback((route: NativeRoute) => {
    if (route.status === 'pending') setReview(true)
    else {
      open.current(route.date)
      setFocus({ date: route.date, exerciseId: route.exerciseId })
    }
  }, [])

  const refresh = useCallback(async (reveal = false) => {
    if (!nativeCardio) return
    // El evento de foco y el toque de la notificación pueden llegar juntos.
    if (reveal) requestedOpen.current = true
    const request = ++generation.current
    try {
      const next = await nativeCardio.getTrackingState()
      if (request !== generation.current) return
      setFailed(false)
      const revealRoute = requestedOpen.current
      requestedOpen.current = false
      const route = next.route
      const previous = last.current
      last.current = route
      setState(next)
      if (!route) {
        setReview(false)
        setFocus(undefined)
      } else if (revealRoute || previous?.id !== route.id ||
        (route.status === 'pending' && previous.status !== 'pending')) {
        show(route)
      }
    } catch {
      if (request === generation.current) setFailed(true)
    }
  }, [show])

  useEffect(() => {
    if (!nativeCardio) return
    const visible = () => { if (!document.hidden) void refresh() }
    const tap = nativeCardio.addListener('openRoute', () => void refresh(true))
    visible()
    window.addEventListener('focus', visible)
    document.addEventListener('visibilitychange', visible)
    return () => {
      generation.current++
      window.removeEventListener('focus', visible)
      document.removeEventListener('visibilitychange', visible)
      void tap.then((listener) => listener.remove())
    }
  }, [refresh])

  const { route } = state
  useEffect(() => {
    if (!route || route.status === 'pending') return
    // Solo se lee la medición nativa para presentarla en pantalla.
    const interval = window.setInterval(() => { if (!document.hidden) void refresh() }, 1000)
    return () => window.clearInterval(interval)
  }, [route?.status, refresh])

  return (
    <Tracking.Provider value={{ ...state, failed, refresh, show: () => route && show(route) }}>
      <RouteFocus.Provider value={focus}>{children}</RouteFocus.Provider>
      {route?.status === 'pending' && review && (
        <RouteReview key={route.id} route={route} onClose={() => setReview(false)} refresh={refresh} />
      )}
    </Tracking.Provider>
  )
}

export function RouteNotice({ date }: { date?: string }) {
  const { route, show, failed, refresh } = useTracking()
  if (failed) return (
    <div role="alert" className="flex items-center justify-between gap-2 text-sm">
      No se pudo consultar el recorrido.
      <button className="min-h-11 text-accent" onClick={() => refresh()}>Reintentar</button>
    </div>
  )
  if (!route || (route.status !== 'pending' && date === route.date)) return null
  return (
    <button className="mb-2 flex min-h-11 items-center gap-2 text-sm font-medium text-accent" onClick={show}>
      <Footprints size={18} aria-hidden="true" />
      {route.status === 'pending' ? 'Revisar recorrido finalizado' : 'Volver al recorrido'}
    </button>
  )
}

function RouteReview({ route, onClose, refresh }: { route: NativeRoute; onClose: () => void; refresh: () => void }) {
  const [action, setAction] = useState<'discard' | 'manual'>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function acknowledge() {
    await nativeCardio!.control({ id: route.id, action: 'acknowledge' })
    onClose()
    refresh()
  }

  async function complete(discard: boolean) {
    if (busy) return
    setBusy(true)
    try {
      if (!discard) await saveCardio(route, 'gps')
      await acknowledge()
    } catch {
      setFailed(true)
      setBusy(false)
      setAction(undefined)
    }
  }

  if (action === 'discard') return (
    <Confirmation title="¿Descartar este recorrido?" confirm="Descartar" onConfirm={() => void complete(true)}
      onClose={() => setAction(undefined)} busy={busy}>
      <p className="text-sm text-muted">Se perderá la medición pendiente.</p>
    </Confirmation>
  )
  if (action === 'manual') return (
    <CardioForm date={route.date} exerciseId={route.exerciseId} activity={route.activityType} pending={route}
      onSaved={acknowledge} onClose={() => setAction(undefined)} />
  )
  const measured = route.distanceMeters > 0 && route.durationMs > 0
  return (
    <Dialog title="Recorrido finalizado" busy={busy} onClose={onClose}
      subtitle={`${route.activityType === 'walking' ? 'Caminar' : 'Trotar'} · ${formatDate(localDate(route.date))}`}>
      {route.interrupted && <p className="text-sm text-muted">El seguimiento se interrumpió. Se conservó la última medición disponible.</p>}
      <RouteMetrics {...route} />
      {!measured && <p className="text-sm text-muted">Faltan datos del recorrido. Puedes completarlos manualmente.</p>}
      {failed && <p role="alert" className="text-sm text-accent">El recorrido sigue pendiente. Inténtalo de nuevo.</p>}
      <div className="flex gap-2">
        <button className="action-cancel" disabled={busy} onClick={() => setAction('discard')}>Descartar</button>
        <button className="action-confirm" disabled={busy} onClick={() => measured ? void complete(false) : setAction('manual')}>
          {measured ? 'Guardar recorrido' : 'Completar datos'}
        </button>
      </div>
    </Dialog>
  )
}
