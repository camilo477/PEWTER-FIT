import { android, downloadFile } from '../dataBackup/files'
import { BackupError } from '../dataBackup/format'
import { dateId } from '../localDate'

interface BinaryChannel {
  postMessage: (data: ArrayBuffer) => void
  onmessage: ((event: MessageEvent<string>) => void) | null
}

interface PickerOptions {
  suggestedName: string
  types: { description: string; accept: Record<string, string[]> }[]
}

declare global {
  interface Window {
    PewterZip?: BinaryChannel
    showSaveFilePicker?: (options: PickerOptions) => Promise<FileSystemFileHandle>
  }
}

interface Destination {
  write: (bytes: Uint8Array) => Promise<void>
  finish: () => Promise<string>
  abort: () => Promise<void>
}

const failed = 'No se pudo guardar el ZIP. Comprueba el espacio disponible y vuelve a intentarlo.'

function send(channel: BinaryChannel, bytes: Uint8Array) {
  return new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => done(false), 60000)
    function done(ok: boolean) {
      window.clearTimeout(timeout)
      channel.onmessage = null
      if (ok) resolve()
      else reject(new BackupError(failed))
    }
    channel.onmessage = (event) => done(event.data === 'ok')
    try {
      channel.postMessage(bytes.slice().buffer)
    } catch {
      done(false)
    }
  })
}

export async function openDestination(size: number): Promise<Destination> {
  const name = `PewterFit-Videos-${dateId(new Date())}.zip`
  const saved = 'Copia de vídeos guardada.'
  const plugin = android
  if (plugin) {
    const channel = window.PewterZip
    if (!channel) throw new BackupError('Actualiza Android System WebView para exportar vídeos.')
    const { selected } = await plugin.chooseDestination({ name, video: true })
    if (!selected) throw new DOMException('Cancelado', 'AbortError')
    return {
      async write(bytes) {
        const limit = 512 * 1024
        for (let i = 0; i < bytes.length; i += limit) {
          await send(channel, bytes.subarray(i, i + limit))
        }
      },
      async finish() {
        await plugin.finishZip({ cancel: false })
        return saved
      },
      abort: () => plugin.finishZip({ cancel: true }),
    }
  }

  if (window.showSaveFilePicker) {
    const handle = await window.showSaveFilePicker({
      suggestedName: name,
      types: [{ description: 'Vídeos de Pewter Fit', accept: { 'application/zip': ['.zip'] } }],
    })
    const file = await handle.createWritable()
    return {
      write: (bytes) => file.write(bytes.slice()),
      async finish() {
        await file.close()
        return saved
      },
      abort: () => file.abort(),
    }
  }

  // La descarga convencional requiere crear un Blob. Limitarla en los
  // navegadores que no pueden escribir directamente en el archivo elegido.
  if (size > 256 * 1024 * 1024) {
    throw new BackupError('Para exportar más de 256 MiB, usa Chrome o Edge de escritorio o la aplicación Android.')
  }
  const stream = new TransformStream<Uint8Array, Uint8Array>()
  const writer = stream.writable.getWriter()
  const blob = new Response(stream.readable, { headers: { 'Content-Type': 'application/zip' } }).blob()
  void blob.catch(() => {})
  return {
    write: (bytes) => writer.write(bytes),
    async finish() {
      await writer.close()
      return downloadFile(name, await blob)
    },
    abort: () => writer.abort(),
  }
}
