import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useEffectEvent } from 'react'

// El orden de showModal puede diferir del orden de los diálogos en el DOM.
const dialogs = new Set<HTMLDialogElement>()

export function trackDialog(dialog: HTMLDialogElement) {
  dialogs.add(dialog)
  return () => dialogs.delete(dialog)
}

export function useAndroidBack(onBack: () => boolean) {
  const handleBack = useEffectEvent(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      return
    }
    const top = [...dialogs].at(-1)
    if (top) {
      // El mismo evento que Escape respeta los diálogos ocupados y las confirmaciones.
      top.dispatchEvent(new Event('cancel', { cancelable: true }))
      return
    }
    if (!onBack()) void App.minimizeApp()
  })

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return
    const listener = App.addListener('backButton', handleBack)
    return () => { void listener.then((handle) => handle.remove()) }
  }, [])
}
