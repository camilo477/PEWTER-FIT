import { Play, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { setVideo } from '../../db/videos'
import type { VideoAssociation, VideoTarget, YouTubeVideo } from '../../types/video'
import { VideoForm } from './VideoForm'
import { VideoPlayer } from './VideoPlayer'

interface VideoDialogProps {
  target: VideoTarget
  name: string
  video?: VideoAssociation
  play: boolean
  onClose: () => void
}

type Mode = 'menu' | 'play' | 'edit' | 'remove'

export function VideoDialog({ target, name, video, play, onClose }: VideoDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<Mode>(play ? 'play' : 'menu')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const editTitle = video ? 'Cambiar vídeo' : 'Añadir vídeo'
  const title = mode === 'edit' ? editTitle : mode === 'remove' ? 'Quitar vídeo' : name

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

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
    <dialog
      ref={dialog}
      aria-labelledby="video-title"
      className="video-dialog"
      data-player={mode === 'play'}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}
      onClick={(event) => { if (!busy && event.target === event.currentTarget) onClose() }}
    >
      <div className="space-y-4">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 id="video-title" className="text-lg font-semibold tracking-tight">{title}</h2>
            {(mode === 'edit' || mode === 'remove') && (
              <p className="mt-1 text-sm text-muted">{name}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            disabled={busy}
            className="video-icon -mt-2 -mr-2 text-muted"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {mode === 'menu' && (
          <div className="divide-y divide-divider">
            {video && (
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
        {mode === 'play' && video && <VideoPlayer name={name} video={video} />}
        {mode === 'remove' && (
          <>
            <p className="text-sm">Se quitará el vídeo de todas las fechas de {name}. Tus marcas se conservarán.</p>
            <div className="flex gap-3">
              <button className="video-cancel" disabled={busy} onClick={onClose}>Cancelar</button>
              <button className="video-confirm" disabled={busy} onClick={() => save(null)}>Quitar vídeo</button>
            </div>
          </>
        )}
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
      </div>
    </dialog>
  )
}
