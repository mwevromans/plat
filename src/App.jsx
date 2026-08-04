import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { DialectProvider } from './context/DialectContext'
import Layout from './components/Layout'
import DeepLinkHandler from './components/DeepLinkHandler'
import { stelStatusBalkIn } from './lib/statusbar'
import Home from './pages/Home'
import Inloggen from './pages/Inloggen'
import Woordenboek from './pages/Woordenboek'
import Woord from './pages/Woord'
import Vertalen from './pages/Vertalen'
import Vertalingen from './pages/Vertalingen'
import MijnAanvragen from './pages/MijnAanvragen'
import DialectAanvragen from './pages/DialectAanvragen'
import Beheer from './pages/Beheer'
import Insturen from './pages/Insturen'
import Platform from './pages/Platform'

export default function App() {
  useEffect(() => {
    stelStatusBalkIn()
  }, [])

  return (
    <AuthProvider>
      <DeepLinkHandler />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/inloggen" element={<Inloggen />} />
          <Route path="/mijn-aanvragen" element={<MijnAanvragen />} />
          <Route path="/dialect-aanvragen" element={<DialectAanvragen />} />
          <Route path="/platform" element={<Platform />} />
          <Route path="/:dialectSlug" element={<DialectProvider />}>
            <Route index element={<Navigate to="woordenboek" replace />} />
            <Route path="woordenboek" element={<Woordenboek />} />
            <Route path="vertalingen" element={<Vertalingen />} />
            <Route path="woord/:woordSlug" element={<Woord />} />
            <Route path="vertalen" element={<Vertalen />} />
            <Route path="insturen" element={<Insturen />} />
            <Route path="beheer" element={<Beheer />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}
