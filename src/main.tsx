import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles.css'
import { TimerProvider } from './components/timers/TimerProvider'
import { VideoProvider } from './components/video/VideoActions'
import { TodayScreen } from './screens/TodayScreen'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TimerProvider>
      <VideoProvider>
        <TodayScreen />
      </VideoProvider>
    </TimerProvider>
  </StrictMode>,
)
