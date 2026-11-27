import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Root } from './App'
import './index.css'

const preview = new URLSearchParams(window.location.search).get('preview') ?? undefined

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root preview={preview} />
  </StrictMode>,
)
