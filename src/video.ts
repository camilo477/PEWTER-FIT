import type { YouTubeVideo } from './types/video'

const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com'])
const shortHosts = new Set(['youtu.be', 'www.youtu.be'])

export function parseYouTubeLink(input: string): YouTubeVideo | null {
  const text = input.trim()
  if (!text || /[\s\\<>]/.test(text)) return null

  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  if (url.username || url.password || url.port) return null

  const path = url.pathname.replace(/\/$/, '')
  let id: string | null | undefined
  if (shortHosts.has(url.hostname)) {
    id = path.slice(1)
  } else if (youtubeHosts.has(url.hostname)) {
    if (path === '/watch' && url.searchParams.getAll('v').length === 1) {
      id = url.searchParams.get('v')
    } else {
      id = path.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]
    }
  }
  if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null
  return { type: 'youtube', youtubeId: id, portrait: path.startsWith('/shorts/') }
}

// Algunos selectores no informan el tipo. La vista previa aún debe decodificar el vídeo.
export function withVideoType(file: File) {
  if (file.type && file.type !== 'application/octet-stream') return file
  const extension = file.name.match(/\.(mp4|webm)$/i)?.[1]
  if (!extension) return file

  return new File([file], file.name, {
    type: `video/${extension.toLowerCase()}`,
    lastModified: file.lastModified,
  })
}

export function fileSize(bytes: number) {
  const unit = bytes >= 1e9 ? 'GB' : bytes >= 1e6 ? 'MB' : 'kB'
  const size = bytes / (unit === 'GB' ? 1e9 : unit === 'MB' ? 1e6 : 1e3)
  return `${size.toLocaleString('es-ES', { maximumFractionDigits: 1 })} ${unit}`
}

export async function storageWarning(size: number) {
  try {
    const estimate = await navigator.storage?.estimate?.()
    if (estimate?.quota == null || estimate.usage == null) return
    const free = Math.max(0, estimate.quota - estimate.usage)
    if (size > free) return 'Es posible que no quede espacio suficiente para guardar este vídeo.'
    if (size >= free / 4) {
      return `Este archivo ocuparía al menos una cuarta parte de los ${fileSize(free)} disponibles.`
    }
  } catch {
    // La estimación es opcional. La escritura puede fallar por cuota igualmente.
  }
}
