import React from 'react'
import Dashboard from './pages/Dashboard'

export default function App(){
  return (
    <div className="app-root">
      <header className="app-header">
        <div className="brand">CashFlow Match</div>
        <nav className="top-nav">O2C Cash Application</nav>
      </header>
      <main className="app-main">
        <Dashboard />
      </main>
    </div>
  )
}
