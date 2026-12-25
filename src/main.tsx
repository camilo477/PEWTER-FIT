import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles.css'
import { VideoProvider } from './components/video/VideoActions'
import { TodayScreen } from './screens/TodayScreen'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <VideoProvider>
      <TodayScreen />
    </VideoProvider>
  </StrictMode>,
)
