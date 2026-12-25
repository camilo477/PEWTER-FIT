import { ExternalLink } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { videoAssets } from '../../db/database'
import type { VideoAssociation, YouTubeVideo } from '../../types/video'

export function LocalPlayer({ blob, onValid }: { blob: Blob; onValid?: (valid: boolean) => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState(false)
  const preview = !!onValid

  useEffect(() => {
    const video = ref.current!
    const url = URL.createObjectURL(blob)
    video.src = url
    if (!preview) {
      // Si el navegador exige otro toque, siguen disponibles los controles nativos.
      video.play().catch(() => {})
    }
    return () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
    }
  }, [blob, preview])

  function validate(valid: boolean) {
    setError(!valid)
    onValid?.(valid)
  }

  return (
    <>
      <video
        ref={ref}
        controls
        playsInline
        preload="auto"
        className="mx-auto w-full rounded-xl bg-black object-contain"
        onLoadedData={(event) => validate(event.currentTarget.videoWidth > 0)}
        onError={() => validate(false)}
      />
      {error && (
        <p role="alert" className="text-sm text-accent">
          El navegador no puede reproducir este archivo. Prueba con otro MP4 o WebM.
        </p>
      )}
    </>
  )
}

export function YouTubePlayer({ video, name }: { video: YouTubeVideo; name: string }) {
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const refresh = () => setOnline(navigator.onLine)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    return () => {
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
    }
  }, [])

  return (
    <>
      {online ? (
        <iframe
          title={`Vídeo de ${name}`}
          className={`mx-auto min-h-[200px] w-full rounded-xl bg-black ${video.portrait ? 'aspect-9/16' : 'aspect-video'}`}
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&playsinline=1`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <p role="status" className="text-sm text-muted">Necesitas conexión a internet para ver este vídeo.</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
        {online && <span className="text-muted">¿No se reproduce aquí?</span>}
        <a
          className="flex min-h-11 items-center gap-1.5 font-medium text-accent"
          href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir en YouTube <ExternalLink aria-hidden="true" size={16} />
        </a>
      </div>
    </>
  )
}

export function VideoPlayer({ video, name }: { video: VideoAssociation; name: string }) {
  const [blob, setBlob] = useState<Blob | null>()

  useEffect(() => {
    if (video.type !== 'local') return
    let active = true
    videoAssets.get(video.assetId).then(
      (asset) => { if (active) setBlob(asset?.blob ?? null) },
      () => { if (active) setBlob(null) },
    )
    return () => { active = false }
  }, [video])

  if (video.type === 'youtube') return <YouTubePlayer video={video} name={name} />
  if (blob === undefined) return <p role="status">Cargando vídeo…</p>
  if (!blob) return <p role="alert">No se pudo abrir el vídeo local.</p>
  return <LocalPlayer blob={blob} />
}
