import type { VideoTarget, YouTubeVideo } from '../types/video'
import { db, videoAssets, videoAssociations } from './database'

// Se identifican archivos iguales por contenido sin leer todo el vídeo en memoria.
async function fileId(file: File) {
  const blockSize = 4 * 1024 * 1024
  const hashes = new Uint8Array(Math.ceil(file.size / blockSize) * 32)
  for (let start = 0; start < file.size; start += blockSize) {
    const block = await file.slice(start, start + blockSize).arrayBuffer()
    const hash = await crypto.subtle.digest('SHA-256', block)
    hashes.set(new Uint8Array(hash), (start / blockSize) * 32)
  }
  const digest = await crypto.subtle.digest('SHA-256', hashes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function setVideo(target: VideoTarget, source: File | YouTubeVideo | null) {
  const next = source instanceof File
    ? { type: 'local' as const, assetId: await fileId(source), file: source }
    : source

  await db.transaction('rw', videoAssociations, videoAssets, async () => {
    const previous = await videoAssociations.get(target)
    if (!next) {
      await videoAssociations.delete(target)
    } else if (next.type === 'local') {
      const { assetId, file } = next
      const exists = await videoAssets.where('id').equals(assetId).count()
      if (!exists) {
        await videoAssets.add({
          id: assetId,
          fileName: file.name,
          blob: file.slice(0, file.size, file.type),
        })
      }
      await videoAssociations.put({ target, type: 'local', assetId })
    } else {
      await videoAssociations.put({ ...next, target })
    }

    if (previous?.type === 'local') {
      const references = await videoAssociations.where('assetId').equals(previous.assetId).count()
      if (!references) await videoAssets.delete(previous.assetId)
    }
  })
}
