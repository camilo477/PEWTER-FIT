import { FileVideo, Play } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { YouTubeVideo } from '../../types/video'
import { fileSize, parseYouTubeLink, storageWarning, withVideoType } from '../../video'
import { LocalPlayer, YouTubePlayer } from './VideoPlayer'

interface VideoFormProps {
  name: string
  busy: boolean
  onSave: (source: File | YouTubeVideo) => void
  onCancel: () => void
}

export function VideoForm({ name, busy, onSave, onCancel }: VideoFormProps) {
  const fileInput = useId()
  const [local, setLocal] = useState(false)
  const [url, setUrl] = useState('')
  const [preview, setPreview] = useState(false)
  const [file, setFile] = useState<File>()
  const [compatible, setCompatible] = useState(false)
  const [valid, setValid] = useState(false)
  const [warning, setWarning] = useState<string>()
  const youtube = parseYouTubeLink(url)
  const source = local ? (valid && file) : youtube

  useEffect(() => {
    if (!file) return
    let active = true
    storageWarning(file.size).then((message) => { if (active) setWarning(message) })
    return () => { active = false }
  }, [file])

  function selectFile(selected?: File) {
    const next = selected && withVideoType(selected)
    setValid(false)
    setWarning(undefined)
    setCompatible(!!next && next.size > 0 && next.type.startsWith('video/') &&
      document.createElement('video').canPlayType(next.type) !== '')
    setFile(next)
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      if (source && !busy) onSave(source)
    }}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-canvas p-1 text-[0.8125rem] font-medium">
          <button
            type="button"
            aria-pressed={!local}
            className="video-tab"
            onClick={() => { selectFile(); setLocal(false) }}
          >
            Enlace de YouTube
          </button>
          <button
            type="button"
            aria-pressed={local}
            className="video-tab"
            onClick={() => { setPreview(false); setLocal(true) }}
          >
            Desde mi dispositivo
          </button>
        </div>
        {local ? (
          <>
            <input
              id={fileInput}
              className="peer sr-only"
              type="file"
              accept="video/*,.mp4,.webm"
              onChange={(event) => selectFile(event.target.files?.[0])}
            />
            <label
              htmlFor={fileInput}
              className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-control text-sm peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
            >
              <FileVideo size={18} aria-hidden="true" /> Seleccionar vídeo
            </label>
            {file && (
              <>
                <p className="text-sm wrap-anywhere">
                  {file.name} <span className="text-muted">· {fileSize(file.size)}</span>
                </p>
                {compatible ? (
                  <LocalPlayer key={file.name} blob={file} onValid={setValid} />
                ) : (
                  <p role="alert" className="text-sm text-accent">Selecciona un vídeo compatible, como MP4 o WebM.</p>
                )}
                {warning && <p role="status" className="text-sm text-muted">{warning}</p>}
              </>
            )}
          </>
        ) : (
          <>
            <input
              aria-label="Enlace de YouTube"
              aria-invalid={!!url && !youtube}
              placeholder="Pega el enlace de YouTube"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={url}
              onChange={(event) => { setPreview(false); setUrl(event.target.value) }}
              className="min-h-12 w-full rounded-xl border border-control bg-canvas px-3 placeholder:text-muted"
            />
            {url && !youtube && (
              <p role="alert" className="text-sm text-accent">Introduce un enlace válido de un vídeo de YouTube.</p>
            )}
            {youtube && (preview ? (
              <YouTubePlayer video={youtube} name={name} />
            ) : (
              <button type="button" className="video-option" onClick={() => setPreview(true)}>
                <Play size={18} aria-hidden="true" /> Vista previa
              </button>
            ))}
          </>
        )}
        <div className="flex gap-3">
          <button className="action-cancel" type="button" onClick={onCancel}>Cancelar</button>
          <button className="action-confirm" type="submit" disabled={!source}>
            {busy ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
