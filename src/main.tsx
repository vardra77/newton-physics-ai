import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.js'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode> {/* TODO remove this as to not run useeffect twice */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
