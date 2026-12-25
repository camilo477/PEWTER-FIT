import { Download, FileUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { saveFile } from '../dataBackup/files'
import { BackupError } from '../dataBackup/format'
import { exportBackup, prepareRestore } from '../dataBackup/storage'
import { Dialog } from './Dialog'

type Preview = Awaited<ReturnType<typeof prepareRestore>>

interface Props {
  pending: boolean
  onClose: () => void
  onRestored: () => void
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
      <div className="text-sm">
        <p className="font-medium">Copia del <time dateTime={preview.exportedAt}>{date}</time></p>
        <dl className="mt-3 space-y-1.5 tabular-nums">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="text-sm/5">
        Al confirmar, los datos de esta copia reemplazarán los registros, rutinas, preferencias y enlaces actuales.
        Los archivos de vídeo de este dispositivo se conservarán.
      </p>
      {preview.missingVideo && (
        <p className="text-sm/5 text-muted">
          Faltan vídeos locales en este dispositivo. Podrás volver a elegirlos desde «Cambiar vídeo».
        </p>
      )}
    </>
  )
}

export function BackupDialog({ pending, onClose, onRestored }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<Preview>()
  const [busy, setBusy] = useState<string>()
  const [error, setError] = useState<string>()
  const [message, setMessage] = useState<string>()
  const disabled = pending || !!busy

  useEffect(() => {
    const picker = input.current!
    function cancelPicker(event: Event) {
      event.stopPropagation()
      setError(undefined)
      setMessage('Selección cancelada.')
    }
    picker.addEventListener('cancel', cancelPicker)
    return () => picker.removeEventListener('cancel', cancelPicker)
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

  return (
    <Dialog title={preview ? 'Restaurar datos' : 'Copias de seguridad'} busy={!!busy}
      onClose={preview ? cancel : onClose}>
      {preview ? <Summary preview={preview} /> : (
        <p className="text-sm/5 text-muted">
          La copia incluye tus datos y enlaces de YouTube. Los archivos de vídeo locales quedan fuera.
        </p>
      )}
      <div className="divide-y divide-divider">
        <button type="button" className="video-option" disabled={disabled} onClick={download}>
          <Download size={18} aria-hidden="true" className="text-accent" />
          {preview ? 'Exportar datos actuales' : 'Exportar datos'}
        </button>
        {!preview && (
          <button type="button" className="video-option" disabled={disabled} onClick={() => input.current?.click()}>
            <FileUp size={18} aria-hidden="true" className="text-accent" /> Restaurar datos
          </button>
        )}
      </div>
      <input ref={input} hidden type="file" accept="application/json,.json" aria-label="Seleccionar copia"
        onChange={(event) => {
          review(event.target.files?.[0])
          event.target.value = ''
        }} />
      <p className="text-[0.8125rem]/5 text-muted">
        El archivo contiene información personal sin cifrar. Guárdalo en un lugar privado.
      </p>
      {pending && <p role="alert" className="text-sm">Termina de guardar los cambios pendientes antes de continuar.</p>}
      {error && <p role="alert" className="text-sm text-accent">{error}</p>}
      {(busy || message) && <p role="status" className="text-sm">{busy ?? message}</p>}
      {preview && (
        <div className="flex gap-3">
          <button className="action-cancel" disabled={!!busy} onClick={cancel}>Cancelar</button>
          <button className="action-confirm px-2" disabled={disabled} onClick={restore}>Reemplazar datos</button>
        </div>
      )}
    </Dialog>
  )
}
