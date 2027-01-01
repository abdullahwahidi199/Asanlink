import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'

// Each route mounts its own stylesheet. The landing page and workspace both
// define global type, theme variables, buttons and panels.
const PublicWebsite = lazy(() => import('./features/publicSite/PublicWebsite.jsx'))
const App = lazy(() => import('./App.jsx'))

export default function AppRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<PublicWebsite />} />
        <Route path="*" element={<App />} />
      </Routes>
    </Suspense>
  )
}
