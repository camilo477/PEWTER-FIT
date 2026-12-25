import { useLayoutEffect, useRef } from 'react'

export function useExercisePanel(ready = true) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const panel = ref.current
    if (!ready || !panel) return

    // Esperar las sugerencias antes de medir. El margen de desplazamiento
    // de la página ya reserva la navegación y la cuenta regresiva.
    panel.closest('li')?.scrollIntoView({ block: 'nearest' })

    const revealField = () => {
      const field = document.activeElement
      if (!(field instanceof HTMLInputElement) || !panel.contains(field) || field.closest('dialog')) return
      const bounds = field.getBoundingClientRect()
      const padding = getComputedStyle(document.documentElement).scrollPaddingBottom
      const bottom = window.innerHeight - parseFloat(padding)
      // Mostrar también los ajustes de peso y repeticiones si caben sin
      // desplazar fuera de la pantalla la serie que se está escribiendo.
      const controls = panel.getBoundingClientRect().bottom
      const fits = field.classList.contains('series-value') && controls - bounds.top <= bottom - 12
      const shift = (fits ? controls : bounds.bottom) - bottom
      if (shift > 0) window.scrollBy(0, shift)
    }

    panel.addEventListener('focusin', revealField)
    window.addEventListener('resize', revealField)
    return () => {
      panel.removeEventListener('focusin', revealField)
      window.removeEventListener('resize', revealField)
    }
  }, [ready])

  return ref
}
