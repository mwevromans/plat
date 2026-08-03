import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { DialectProvider } from './context/DialectContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Inloggen from './pages/Inloggen'
import Woordenboek from './pages/Woordenboek'
import Woord from './pages/Woord'
import Vertalen from './pages/Vertalen'
import MijnAanvragen from './pages/MijnAanvragen'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/inloggen" element={<Inloggen />} />
          <Route path="/mijn-aanvragen" element={<MijnAanvragen />} />
          <Route path="/:dialectSlug" element={<DialectProvider />}>
            <Route index element={<Navigate to="woordenboek" replace />} />
            <Route path="woordenboek" element={<Woordenboek />} />
            <Route path="woord/:woordSlug" element={<Woord />} />
            <Route path="vertalen" element={<Vertalen />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}
