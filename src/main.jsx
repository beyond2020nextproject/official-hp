import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { HashRouter } from 'react-router-dom'
import { MemberSessionProvider } from './context/MemberSession.jsx'

createRoot(document.getElementById('root')).render(
    <HashRouter basename="/">
        <MemberSessionProvider>
            <App />
        </MemberSessionProvider>
    </HashRouter>
)
