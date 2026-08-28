import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { runMigrations } from './lib/storage'
import './index.css'

runMigrations()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
