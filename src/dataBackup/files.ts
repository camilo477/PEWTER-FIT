import { Capacitor, registerPlugin } from '@capacitor/core'
import { dateId } from '../localDate'

interface NativeBackup {
  chooseDestination(options: { name: string; video?: boolean }): Promise<{ selected: boolean }>
  finishZip(options: { cancel: boolean }): Promise<void>
  write(options: { json: string }): Promise<void>
}

export const android = Capacitor.getPlatform() === 'android' ? registerPlugin<NativeBackup>('Backup') : undefined

export async function saveFile(json: string) {
  const name = `PewterFit-${dateId(new Date())}.json`
  if (android) {
    const { selected } = await android.chooseDestination({ name })
    if (!selected) return 'Exportación cancelada.'
    await android.write({ json })
    return 'Copia guardada.'
  }

  return downloadFile(name, new Blob([json], { type: 'application/json' }))
}

export function downloadFile(name: string, file: Blob) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(file)
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  return 'Descarga solicitada. Comprueba las descargas del navegador.'
}
