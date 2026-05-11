import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import './styles/global.css'
import App from './App.jsx'
import { Toaster } from 'sonner'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Toaster />
  </StrictMode>,
)
