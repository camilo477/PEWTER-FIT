import { Pencil, Play, Plus, RefreshCw, Timer, TimerReset, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { setVideo } from '../../db/videos'
import type { VideoAssociation, VideoTarget, YouTubeVideo } from '../../types/video'
import { Dialog } from '../Dialog'
import { DurationForm, type DurationOption } from '../timers/DurationForm'
import { VideoTimer } from '../timers/TimerBar'
import { VideoForm } from './VideoForm'
import { VideoPlayer } from './VideoPlayer'

interface VideoDialogProps {
  target: VideoTarget
  name: string
  video?: VideoAssociation
  missing?: boolean
  play: boolean
  duration?: DurationOption
  onEditWorkout?: () => void
  onResumeWorkout?: () => void
  onClose: () => void
}

type Mode = 'menu' | 'play' | 'edit' | 'remove' | 'timer'

export function VideoDialog({
  target, name, video, missing, play, duration, onEditWorkout, onResumeWorkout, onClose,
}: VideoDialogProps) {
  const [mode, setMode] = useState<Mode>(play ? 'play' : 'menu')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const editTitle = video ? 'Cambiar vídeo' : 'Añadir vídeo'
  const title = mode === 'edit' ? editTitle : mode === 'remove' ? 'Quitar vídeo' : mode === 'timer' ? 'Temporizador' : name

  async function save(source: File | YouTubeVideo | null) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await setVideo(target, source)
      onClose()
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'QuotaExceededError') {
        setError('No hay espacio suficiente. Libera espacio o elige un vídeo más pequeño.')
      } else {
        setError('No se pudo guardar el cambio. Inténtalo de nuevo.')
      }
      setBusy(false)
    }
  }

  return (
    <Dialog
      title={title}
      subtitle={mode === 'edit' || mode === 'remove' || mode === 'timer' ? name : undefined}
      player={mode === 'play'}
      busy={busy}
      onClose={onClose}
    >
      {mode === 'menu' && (
        <div className="divide-y divide-divider">
          {duration && (
            <button className="video-option" onClick={() => setMode('timer')}>
              <Timer size={18} aria-hidden="true" /> Iniciar temporizador
            </button>
          )}
          {onResumeWorkout && (
            <button className="video-option" onClick={() => {
              onClose()
              onResumeWorkout()
            }}>
              <TimerReset size={18} aria-hidden="true" /> Reanudar entrenamiento
            </button>
          )}
          {onEditWorkout && (
            <button
              className="video-option"
              onClick={() => {
                onClose()
                onEditWorkout()
              }}
            >
              <Pencil size={18} aria-hidden="true" /> Editar entrenamiento
            </button>
          )}
          {missing && video?.type === 'local' && (
            <p className="py-3 text-sm text-muted wrap-anywhere">
              El vídeo local {video.file?.fileName} no está en este dispositivo. Restaura el ZIP en «Copias de seguridad» o vuelve a seleccionarlo en «Cambiar vídeo».
            </p>
          )}
          {video && !missing && (
            <button className="video-option" onClick={() => setMode('play')}>
              <Play size={18} aria-hidden="true" /> Ver vídeo
            </button>
          )}
          <button className="video-option" onClick={() => setMode('edit')}>
            {video ? <RefreshCw size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
            {editTitle}
          </button>
          {video && (
            <button className="video-option text-accent" onClick={() => setMode('remove')}>
              <Trash2 size={18} aria-hidden="true" /> Quitar vídeo
            </button>
          )}
        </div>
      )}
      {mode === 'edit' && (
        <VideoForm name={name} busy={busy} onSave={save} onCancel={onClose} />
      )}
      {mode === 'timer' && duration && <DurationForm duration={duration} name={name} onClose={onClose} />}
      {mode === 'play' && video && (
        <>
          <VideoPlayer name={name} video={video} />
          <VideoTimer />
        </>
      )}
      {mode === 'remove' && (
        <>
          <p className="text-sm">Se quitará el vídeo de todas las fechas de {name}. Tus marcas se conservarán.</p>
          <div className="flex gap-3">
            <button className="action-cancel" disabled={busy} onClick={onClose}>Cancelar</button>
            <button className="action-confirm" disabled={busy} onClick={() => save(null)}>Quitar vídeo</button>
          </div>
        </>
      )}
      {error && <p role="alert" className="text-sm text-accent">{error}</p>}
    </Dialog>
  )
}
