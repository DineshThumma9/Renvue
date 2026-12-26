import { useEffect, useState, lazy, Suspense } from 'react'
import Landing from './landing/Landing'

const Dashboard = lazy(() => import('./Dashboard'))

const DASHBOARD_VIEWS = new Set(['overview', 'cases', 'agent-lab', 'analytics', 'charts', 'grid'])

function isDashboardHash(hash: string) {
  const raw = hash.replace(/^#\/?/, '')
  return raw === 'dashboard' || raw.startsWith('dashboard/') || DASHBOARD_VIEWS.has(raw)
}

export default function App() {
  const [showDashboard, setShowDashboard] = useState(() => isDashboardHash(window.location.hash))

  useEffect(() => {
    const syncRoute = () => setShowDashboard(isDashboardHash(window.location.hash))
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    document.title = showDashboard
      ? 'Renvue — Recovery Ops'
      : 'Renvue — Autonomous revenue recovery for PayPal merchants'

    if (showDashboard) {
      window.scrollTo(0, 0)
    } else if (
      window.location.hash === '' ||
      window.location.hash === '#/' ||
      window.location.hash === '#top'
    ) {
      window.scrollTo(0, 0)
    }
  }, [showDashboard])

  if (showDashboard) {
    return (
      <Suspense fallback={<div className="min-h-screen w-full bg-page" aria-hidden="true" />}>
        <Dashboard />
      </Suspense>
    )
  }

  return <Landing />
}
