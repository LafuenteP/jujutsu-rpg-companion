/**
 * Ponto de entrada do app React: rotas, sessão e estilos globais.
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { SessaoProvider } from './lib/sessao'
import './styles/tokens.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <SessaoProvider>
      <App />
    </SessaoProvider>
  </BrowserRouter>,
)
