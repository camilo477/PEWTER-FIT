import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles.css'
import { TimerProvider } from './components/timers/TimerProvider'
import { VideoProvider } from './components/video/VideoActions'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TimerProvider>
      <VideoProvider>
        <App />
      </VideoProvider>
    </TimerProvider>
  </StrictMode>,
)
