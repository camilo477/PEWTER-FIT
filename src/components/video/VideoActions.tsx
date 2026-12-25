import { liveQuery } from 'dexie'
import { Ellipsis, Play } from 'lucide-react'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { db, videoAssets, videoAssociations } from '../../db/database'
import type { VideoAssociation, VideoTarget } from '../../types/video'
import type { DurationOption } from '../timers/DurationForm'
import { VideoDialog } from './VideoDialog'

interface Selection {
  target: VideoTarget
  name: string
  video?: VideoAssociation
  missing?: boolean
  play: boolean
  duration?: DurationOption
  onEditWorkout?: () => void
  onResumeWorkout?: () => void
}

interface VideoContextValue {
  links: Map<VideoTarget, VideoAssociation> | undefined
  available: Set<string>
  open: (selection: Selection) => void
}

const VideoContext = createContext<VideoContextValue | null>(null)

export function VideoProvider({ children }: { children: ReactNode }) {
  const [links, setLinks] = useState<VideoContextValue['links']>()
  const [available, setAvailable] = useState(new Set<string>())
  const [selection, setSelection] = useState<Selection>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (failed) return
    const subscription = liveQuery(() => db.transaction('r', videoAssociations, videoAssets, async () => ({
      rows: await videoAssociations.toArray(),
      ids: await videoAssets.toCollection().primaryKeys(),
    }))).subscribe({
      next: ({ rows, ids }) => {
        setLinks(new Map(rows.map((row) => [row.target, row])))
        setAvailable(new Set(ids))
      },
      error: () => setFailed(true),
    })
    return () => subscription.unsubscribe()
  }, [failed])

  return (
    <VideoContext.Provider value={{ links: failed ? undefined : links, available, open: setSelection }}>
      {children}
      {failed && (
        <div role="alert" className="page-width fixed inset-x-0 bottom-(--nav-space) flex items-center justify-between bg-surface text-sm">
          No se pudieron cargar los vídeos.
          <button className="min-h-11 text-accent" onClick={() => setFailed(false)}>Reintentar</button>
        </div>
      )}
      {selection && <VideoDialog {...selection} onClose={() => setSelection(undefined)} />}
    </VideoContext.Provider>
  )
}

type ActionProps = Pick<Selection, 'target' | 'name' | 'onEditWorkout' | 'onResumeWorkout' | 'duration'>

export function VideoActions({ target, name, onEditWorkout, onResumeWorkout, duration }: ActionProps) {
  const { links, available, open } = useContext(VideoContext)!
  const video = links?.get(target)
  const missing = video?.type === 'local' && !available.has(video.assetId)

  return (
    <div className="flex shrink-0 items-center">
      {video && !missing && (
        <button
          type="button"
          aria-label={`Ver vídeo de ${name}`}
          className="icon-button text-accent"
          onClick={() => open({ target, name, video, play: true })}
        >
          <Play size={17} fill="currentColor" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        aria-label={onEditWorkout ? `Opciones de entrenamiento de ${name}` :
          duration ? `Opciones de ${name}` : `Opciones de vídeo de ${name}`}
        aria-haspopup="dialog"
        disabled={!links}
        className="icon-button text-muted"
        onClick={() => open({ target, name, video, missing, play: false, onEditWorkout, onResumeWorkout, duration })}
      >
        <Ellipsis size={18} aria-hidden="true" />
      </button>
    </div>
  )
}
