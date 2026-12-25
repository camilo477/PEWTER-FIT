import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles.css'
import { TodayScreen } from './screens/TodayScreen'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TodayScreen />
  </StrictMode>,
)
