import { Download, FileUp } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { saveFile } from '../dataBackup/files'
import { BackupError } from '../dataBackup/format'
import { exportBackup, prepareRestore } from '../dataBackup/storage'
import { useLocalQuery } from '../hooks/useLocalQuery'
import { fileSize } from '../video'
import { exportVideos, reviewVideos, type Operation, type VideoPreview } from '../videoBackup/archive'
import { readInventory } from '../videoBackup/inventory'
import { Dialog } from './Dialog'

type Preview = Awaited<ReturnType<typeof prepareRestore>>

interface Props {
  pending: boolean
  onClose: () => void
  onRestored: () => void
}

function Counts({ rows }: { rows: readonly (readonly [string, string | number])[] }) {
  return (
    <dl className="space-y-2 text-sm tabular-nums">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-muted">{label}</dt><dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

interface SectionProps {
  title: 'Datos' | 'Vídeos locales'
  disabled: boolean
  onExport?: () => void
  onImport: () => void
  children: ReactNode
}

function BackupSection({ title, disabled, onExport, onImport, children }: SectionProps) {
  const subject = title === 'Datos' ? 'datos' : 'vídeos'
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-1 text-sm/5 text-muted">{children}</div>
      <div className="mt-1 divide-y divide-divider">
        <button className="video-option disabled:opacity-45" disabled={disabled || !onExport} onClick={onExport}>
          <Download size={18} aria-hidden="true" className="text-accent" /> Exportar {subject}
        </button>
        <button className="video-option" disabled={disabled} onClick={onImport}>
          <FileUp size={18} aria-hidden="true" className="text-accent" /> Restaurar {subject}
        </button>
      </div>
    </section>
  )
}

function Summary({ preview }: { preview: Preview }) {
  const rows = [
    ['Sesiones', preview.sessions],
    ['Registros de fuerza', preview.performances],
    ['Recorridos', preview.routes],
    ['Mediciones personales', preview.measurements],
  ] as const
  const date = new Date(preview.exportedAt).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <>
      <p className="text-sm font-medium">Copia del <time dateTime={preview.exportedAt}>{date}</time></p>
      <Counts rows={rows} />
      <p className="text-sm/5">
        Al confirmar, los datos de esta copia reemplazarán los registros, rutinas, preferencias y enlaces actuales.
        Los archivos de vídeo de este dispositivo se conservarán.
      </p>
      {preview.missingVideo && (
        <p className="text-sm/5 text-muted">
          Faltan vídeos locales en este dispositivo. Después podrás recuperarlos con «Restaurar vídeos».
        </p>
      )}
    </>
  )
}

export function BackupDialog({ pending, onClose, onRestored }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const zip = useRef<HTMLInputElement>(null)
  const [videoPreview, setVideoPreview] = useState<VideoPreview>()
  const [controller, setController] = useState<AbortController>()
  const [percent, setPercent] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [preview, setPreview] = useState<Preview>()
  const [busy, setBusy] = useState<string>()
  const [error, setError] = useState<string>()
  const [message, setMessage] = useState<string>()
  const disabled = pending || !!busy
  const inventory = useLocalQuery(busy || videoPreview || preview ? undefined : 'videos', readInventory, attempt)
  const available = inventory?.data
  const count = available?.videos.length ?? 0

  useEffect(() => {
    const pickers = [input.current!, zip.current!]
    function cancelPicker(event: Event) {
      event.stopPropagation()
      setError(undefined)
      setMessage('Selección cancelada.')
    }
    pickers.forEach((picker) => picker.addEventListener('cancel', cancelPicker))
    return () => pickers.forEach((picker) => picker.removeEventListener('cancel', cancelPicker))
  }, [])

  async function perform(label: string, fallback: string, run: () => Promise<void>) {
    if (disabled) return
    setError(undefined)
    setMessage(undefined)
    setBusy(label)
    try {
      await run()
    } catch (cause) {
      setError(cause instanceof BackupError ? cause.message : fallback)
    } finally {
      setBusy(undefined)
    }
  }

  function download() {
    void perform('Preparando copia…', 'No se pudo guardar la copia. Inténtalo de nuevo.', async () => {
      setMessage(await saveFile(await exportBackup()))
    })
  }

  function cancel() {
    setPreview(undefined)
    setVideoPreview(undefined)
    setError(undefined)
    setMessage('Restauración cancelada. Tus datos se mantienen intactos.')
  }

  function review(file?: File) {
    if (!file) return cancel()
    void perform('Comprobando la copia…', 'No se pudo leer el archivo. Vuelve a seleccionarlo.', async () => {
      setPreview(await prepareRestore(await file.text()))
    })
  }

  function restore() {
    if (!preview) return
    void perform('Restaurando datos…', 'No se pudo restaurar la copia. Se conservaron tus datos.', async () => {
      await preview.restore()
      setPreview(undefined)
      setMessage('Datos restaurados correctamente.')
      onRestored()
    })
  }

  function processVideos(label: string, run: (operation: Operation) => Promise<void>) {
    void perform(label, 'No se pudo completar la operación. Comprueba el espacio disponible e inténtalo de nuevo.', async () => {
      const control = new AbortController()
      setController(control)
      setPercent(0)
      try {
        await run({ signal: control.signal, progress: (fraction) => setPercent(Math.floor(fraction * 100)) })
      } catch (cause) {
        if (cause instanceof BackupError) throw cause
        if (control.signal.aborted || (cause instanceof Error && cause.name === 'AbortError')) {
          setMessage('Operación cancelada.')
        } else throw cause
      } finally {
        setController(undefined)
      }
    })
  }

  function restoreVideos() {
    if (!videoPreview) return
    processVideos('Restaurando vídeos…', async (operation) => {
      setVideoPreview(undefined)
      const added = await videoPreview.restore(operation)
      setMessage(added === 1 ? 'Se restauró un vídeo.' : `Se restauraron ${added} vídeos.`)
    })
  }

  const title = preview ? 'Restaurar datos' : videoPreview ? 'Restaurar vídeos' : 'Copias de seguridad'
  return (
    <Dialog title={title} busy={!!busy} onClose={preview || videoPreview ? cancel : onClose}>
      {preview ? (
        <>
          <Summary preview={preview} />
          <button type="button" className="video-option" disabled={disabled} onClick={download}>
            <Download size={18} aria-hidden="true" className="text-accent" /> Exportar datos actuales
          </button>
        </>
      ) : videoPreview ? (
        <>
          <Counts rows={[
            ['Vídeos encontrados', videoPreview.count], ['Tamaño total', fileSize(videoPreview.size)],
            ['Ya disponibles', videoPreview.existing], ['Por restaurar', videoPreview.newCount],
          ]} />
          <p className="text-sm/5 text-muted">
            {videoPreview.newCount ? 'Solo se añadirán los archivos que faltan. Tus asociaciones se conservarán.'
              : 'Todos los vídeos de la copia ya están disponibles.'}
          </p>
        </>
      ) : !controller && (
        <>
          <BackupSection title="Datos" disabled={disabled} onExport={download} onImport={() => input.current?.click()}>
            Entrenamientos, mediciones y enlaces. Los vídeos locales se guardan aparte.
          </BackupSection>
          <BackupSection title="Vídeos locales" disabled={disabled} onImport={() => zip.current?.click()}
            onExport={available && count ? () => processVideos('Exportando vídeos…', async (operation) => {
              setMessage(await exportVideos(available, operation))
            }) : undefined}>
            {inventory?.failed ? (
              <button className="min-h-11 text-accent" onClick={() => setAttempt(attempt + 1)}>Reintentar lectura de vídeos</button>
            ) : available ? (
              <>
                <p>{count === 1 ? '1 vídeo disponible' : `${count} vídeos disponibles`} · {fileSize(available.size)}</p>
                {!!available.missing && (
                  <p>{available.missing === 1 ? 'Falta un archivo vinculado.' : `Faltan ${available.missing} archivos vinculados.`}
                    {count > 0 && ' El ZIP solo incluirá los disponibles.'}</p>
                )}
              </>
            ) : 'Consultando vídeos…'}
          </BackupSection>
          <p className="text-[0.8125rem]/5 text-muted">
            Las copias contienen información personal sin cifrar. Guárdalas en un lugar privado.
          </p>
        </>
      )}
      <input ref={input} hidden type="file" accept="application/json,.json" aria-label="Seleccionar copia"
        onChange={(event) => {
          review(event.target.files?.[0])
          event.target.value = ''
        }} />
      <input ref={zip} hidden type="file" accept="application/zip,application/x-zip-compressed,.zip" aria-label="Seleccionar ZIP de vídeos"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) processVideos('Comprobando vídeos…', async (operation) => {
            setVideoPreview(await reviewVideos(file, operation))
          })
        }} />
      {pending && <p role="alert" className="text-sm">Termina de guardar los cambios pendientes antes de continuar.</p>}
      {error && <p role="alert" className="text-sm text-accent">{error}</p>}
      {controller ? (
        <>
          <div role="status" className="flex justify-between gap-3 text-sm tabular-nums">
            <span>{busy}</span><span>{percent} %</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-divider">
            <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
          </div>
          <button className="action-cancel w-full" onClick={() => controller.abort()}>Cancelar</button>
        </>
      ) : (busy || message) && <p role="status" className="text-sm">{busy ?? message}</p>}
      {(preview || videoPreview) && (
        <div className="flex gap-3">
          {videoPreview?.newCount === 0 ? (
            <button className="action-cancel" onClick={() => setVideoPreview(undefined)}>Cerrar</button>
          ) : (
            <>
              <button className="action-cancel" disabled={!!busy} onClick={cancel}>Cancelar</button>
              <button className="action-confirm px-2" disabled={disabled} onClick={preview ? restore : restoreVideos}>
                {preview ? 'Reemplazar datos' : 'Restaurar vídeos'}
              </button>
            </>
          )}
        </div>
      )}
    </Dialog>
  )
}
