import { db, videoAssets, videoAssociations } from '../db/database'

export interface VideoInfo {
  assetId: string
  fileName: string
  size: number
  mimeType: string
  path: string
}

// El nombre original solo es metadato. Nunca se usa para construir rutas.
export function videoPath(id: string, type: string) {
  const extension = type === 'video/mp4' ? 'mp4' : type === 'video/webm' ? 'webm' : 'video'
  return `videos/${id}.${extension}`
}

export function readInventory() {
  return db.transaction('r', videoAssets, videoAssociations, async () => {
    const missing = new Set(await videoAssociations.where('assetId').above('').uniqueKeys())
    const videos: VideoInfo[] = []
    let size = 0
    // También incluir archivos que todavía esperan la restauración de su JSON.
    await videoAssets.each(({ id, fileName, blob }) => {
      missing.delete(id)
      size += blob.size
      videos.push({
        assetId: id, fileName, size: blob.size, mimeType: blob.type, path: videoPath(id, blob.type),
      })
    })
    return { videos, size, missing: missing.size }
  })
}

export type Inventory = Awaited<ReturnType<typeof readInventory>>
