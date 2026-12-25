import type { VideoTarget, YouTubeVideo } from '../types/video'
import { db, videoAssets, videoAssociations } from './database'

// El identificador original usa bloques de 4 MiB, aunque el ZIP o el
// selector del dispositivo entreguen el contenido en fragmentos menores.
export async function videoId(size: number, read: (target: WritableStream<Uint8Array>) => Promise<unknown>) {
  const blockSize = 4 * 1024 * 1024
  const hashes = new Uint8Array(Math.ceil(size / blockSize) * 32)
  const block = new Uint8Array(Math.min(size, blockSize))
  let offset = 0
  let used = 0

  async function digestBlock() {
    const hash = await crypto.subtle.digest('SHA-256', block.subarray(0, used))
    hashes.set(new Uint8Array(hash), Math.floor((offset - used) / blockSize) * 32)
    used = 0
  }
  await read(new WritableStream({
    async write(chunk) {
      if (offset + chunk.length > size) throw new Error('Tamaño incorrecto.')
      for (let i = 0; i < chunk.length;) {
        const length = Math.min(block.length - used, chunk.length - i)
        block.set(chunk.subarray(i, i + length), used)
        used += length
        offset += length
        i += length
        if (used === block.length) await digestBlock()
      }
    },
  }))
  if (offset !== size) throw new Error('Vídeo incompleto.')
  if (used) await digestBlock()
  const digest = await crypto.subtle.digest('SHA-256', hashes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function setVideo(target: VideoTarget, source: File | YouTubeVideo | null) {
  const next = source instanceof File
    ? { type: 'local' as const, assetId: await videoId(source.size, (target) => source.stream().pipeTo(target)), file: source }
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
