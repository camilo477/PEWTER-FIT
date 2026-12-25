import {
  BlobReader, TextReader, TextWriter, ZipReader, ZipWriter, type FileEntry,
} from '@zip.js/zip.js/lib/zip-core-custom.js'
import { appId, BackupError } from '../dataBackup/format'
import { db, videoAssets } from '../db/database'
import { videoId } from '../db/videos'
import { openDestination } from './destination'
import { videoPath, type Inventory, type VideoInfo } from './inventory'

const manifestName = 'manifest.json'
const formatVersion = 1
const MiB = 1024 ** 2
const maxManifest = 4 * MiB
const maxVideos = 4096
const maxTotal = 256 * 1024 * MiB
const invalid = 'El ZIP de vídeos es incompatible o está dañado.'
const noSpace = 'No hay espacio suficiente para restaurar los vídeos. Libera espacio y vuelve a intentarlo.'

export interface Operation {
  signal: AbortSignal
  progress: (fraction: number) => void
}

function check(condition: unknown): asserts condition {
  if (!condition) throw new BackupError(invalid)
}

function validateVideo(item: VideoInfo) {
  check(typeof item.assetId === 'string' && /^[a-f0-9]{64}$/.test(item.assetId))
  check(typeof item.fileName === 'string' && item.fileName.trim() && item.fileName.length <= 1024 &&
    !/[\\/\x00-\x1f]/.test(item.fileName) && item.fileName !== '.' && item.fileName !== '..')
  check(typeof item.mimeType === 'string' && /^video\/[a-z0-9.+_-]{1,100}$/.test(item.mimeType))
  check(Number.isSafeInteger(item.size) && item.size > 0 && item.size <= maxTotal)
  check(item.path === videoPath(item.assetId, item.mimeType))
}

function manifest({ videos, size }: Inventory) {
  const text = JSON.stringify({ appId, formatVersion, exportedAt: new Date().toISOString(), videos })
  if (!videos.length) throw new BackupError('Todavía no hay vídeos disponibles para exportar.')
  if (videos.length > maxVideos || size > maxTotal || new Blob([text]).size > maxManifest) {
    throw new BackupError('La selección supera los límites del formato de copia de vídeos.')
  }
  videos.forEach(validateVideo)
  return text
}

export async function exportVideos(inventory: Inventory, { signal, progress }: Operation) {
  const text = manifest(inventory)
  const destination = await openDestination(inventory.size)
  try {
    const stream = new WritableStream<Uint8Array>({
      async write(bytes) {
        signal.throwIfAborted()
        await destination.write(bytes)
      },
    })
    const zip = new ZipWriter(stream, {
      level: 0, bufferedWrite: false, dataDescriptor: true, useWebWorkers: false, signal,
    })
    await zip.add(manifestName, new TextReader(text))
    let written = 0
    for (const item of inventory.videos) {
      signal.throwIfAborted()
      const asset = await videoAssets.get(item.assetId)
      if (!asset || asset.blob.size !== item.size || asset.blob.type !== item.mimeType) {
        throw new BackupError('Los vídeos cambiaron. Vuelve a iniciar la exportación.')
      }
      await zip.add(item.path, new BlobReader(asset.blob), {
        onprogress: (bytes) => progress((written + bytes) / inventory.size),
      })
      written += item.size
    }
    await zip.close()
    signal.throwIfAborted()
    return await destination.finish()
  } catch (error) {
    await destination.abort().catch(() => {})
    throw error
  }
}

// Acotar también las lecturas del directorio central antes de aceptar sus tamaños.
class ArchiveReader extends BlobReader {
  override readUint8Array(offset: number, length: number) {
    check(Number.isSafeInteger(offset) && offset >= 0 && offset <= this.size &&
      Number.isSafeInteger(length) && length >= 0 && length <= 8 * MiB)
    return super.readUint8Array(offset, length)
  }
}

async function directory(reader: ZipReader<Blob>, signal: AbortSignal) {
  const entries = new Map<string, FileEntry>()
  for await (const entry of reader.getEntriesGenerator({ signal })) {
    signal.throwIfAborted()
    check(!entry.directory && !entry.encrypted && !entry.symlink && entry.compressionMethod === 0)
    check(!entry.warnings?.length && entry.compressedSize === entry.uncompressedSize)
    check(entries.size <= maxVideos && !entries.has(entry.filename))
    check(entry.filename === manifestName || /^videos\/[a-f0-9]{64}\.(mp4|webm|video)$/.test(entry.filename))
    check(new TextDecoder().decode(entry.rawFilename) === entry.filename)
    entries.set(entry.filename, entry)
  }
  check(!reader.warnings?.length)
  const header = entries.get(manifestName)
  check(header && header.uncompressedSize <= maxManifest)
  const text = await header.getData(new TextWriter(), { signal })
  const data = JSON.parse(text)
  check(data.appId === appId && data.formatVersion === formatVersion)
  check(typeof data.exportedAt === 'string' && new Date(data.exportedAt).toISOString() === data.exportedAt)
  const videos: VideoInfo[] = data.videos
  check(Array.isArray(videos) && videos.length && videos.length === entries.size - 1)
  const ids = new Set<string>()
  let size = 0
  for (const item of videos) {
    validateVideo(item)
    check(!ids.has(item.assetId) && entries.get(item.path)?.uncompressedSize === item.size)
    ids.add(item.assetId)
    size += item.size
    check(size <= maxTotal)
  }
  return { entries, videos, size }
}

async function checkContainer(blob: Blob) {
  if (['video/mp4', 'video/x-m4v', 'video/quicktime', 'video/3gpp', 'video/3gpp2'].includes(blob.type)) {
    const box = await blob.slice(4, 8).text()
    check(['ftyp', 'moov', 'mdat', 'free', 'wide', 'skip', 'uuid'].includes(box))
  } else if (['video/webm', 'video/x-matroska'].includes(blob.type)) {
    const header = new Uint8Array(await blob.slice(0, 4).arrayBuffer())
    check(header[0] === 0x1a && header[1] === 0x45 && header[2] === 0xdf && header[3] === 0xa3)
  } else if (blob.type === 'video/ogg') {
    check(await blob.slice(0, 4).text() === 'OggS')
  } else {
    check(document.createElement('video').canPlayType(blob.type))
  }
}

interface VerifiedVideo extends VideoInfo {
  offset: number
}

async function checkArchive(file: File, { signal, progress }: Operation) {
  check(file.size > 0 && file.size <= maxTotal + 16 * MiB)
  check(await file.slice(0, 4).text() === 'PK\x03\x04')
  const reader = new ZipReader(new ArchiveReader(file), {
    strictness: 'strict', filenameValidation: 'strict', maxAppendedDataSize: 0,
    checkLocalDirectory: true, checkOverlappingEntry: true, checkCrc32: true, useWebWorkers: false,
  })
  try {
    const { entries, videos, size } = await directory(reader, signal)
    check(size <= file.size)
    const verified: VerifiedVideo[] = []
    let checked = 0
    for (const item of videos) {
      signal.throwIfAborted()
      const entry = entries.get(item.path)!
      // Una sola pasada comprueba el CRC del ZIP y el identificador de Pewter Fit.
      const id = await videoId(item.size, (target) => entry.getData(target, {
        signal, onprogress: (bytes) => progress((checked + bytes) / size),
      }))
      const offset = entry.localDirectory?.dataOffset
      check(id === item.assetId && offset !== undefined && offset + item.size <= file.size)
      await checkContainer(file.slice(offset, offset + item.size, item.mimeType))
      verified.push({ ...item, offset })
      checked += item.size
    }
    return { verified, size }
  } finally {
    await reader.close()
  }
}

async function checkSpace(bytes: number) {
  const estimate = await navigator.storage?.estimate?.().catch(() => undefined)
  if (estimate?.quota !== undefined && estimate.usage !== undefined &&
    bytes > Math.max(0, estimate.quota - estimate.usage)) throw new BackupError(noSpace)
}

export async function reviewVideos(file: File, operation: Operation) {
  const { verified, size } = await checkArchive(file, operation).catch(() => {
    operation.signal.throwIfAborted()
    throw new BackupError(invalid)
  })
  const stored = new Set(await videoAssets.toCollection().primaryKeys())
  const additions = verified.filter((item) => !stored.has(item.assetId))
  const bytes = additions.reduce((sum, item) => sum + item.size, 0)
  await checkSpace(bytes)
  operation.signal.throwIfAborted()
  return {
    size, count: verified.length, existing: verified.length - additions.length, newCount: additions.length,
    async restore({ signal, progress }: Operation) {
      let added = 0
      let done = 0
      try {
        await checkSpace(bytes)
        for (const { assetId, fileName, mimeType, offset, size } of additions) {
          signal.throwIfAborted()
          // STORE permite usar una vista del archivo validado sin descomprimir en memoria.
          const blob = file.slice(offset, offset + size, mimeType)
          const inserted = await db.transaction('rw', videoAssets, async () => {
            if (await videoAssets.where('id').equals(assetId).count()) return false
            await videoAssets.add({ id: assetId, fileName, blob })
            return true
          })
          if (inserted) added++
          done += size
          progress(done / bytes)
        }
        return added
      } catch (cause) {
        const reason = signal.aborted ? 'Restauración cancelada.'
          : cause instanceof BackupError ? cause.message
            : cause instanceof Error && cause.name === 'QuotaExceededError' ? noSpace : 'No se pudo completar la restauración.'
        throw new BackupError(`${reason} Vídeos añadidos: ${added}. Puedes volver a importar el ZIP sin duplicarlos.`)
      }
    },
  }
}

export type VideoPreview = Awaited<ReturnType<typeof reviewVideos>>
