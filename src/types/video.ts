export type VideoTarget = `${'exercise' | 'workout'}:${string}`

export interface YouTubeVideo {
  type: 'youtube'
  youtubeId: string
  portrait: boolean
}

export type VideoAssociation = { target: VideoTarget } & (
  | YouTubeVideo
  | { type: 'local'; assetId: string }
)

export interface VideoAsset {
  id: string
  fileName: string
  blob: Blob
}
