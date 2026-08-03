import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom'
import { DialectProvider } from './DialectContext'
import { useDialect } from './useDialect'
import { AuthContext } from './useAuth'

const { resolvers } = vi.hoisted(() => ({ resolvers: {} }))

vi.mock('../lib/dialecten', () => ({
  getDialectBySlug: vi.fn(
    (slug) => new Promise((resolve) => { resolvers[slug] = resolve })
  ),
}))

function DialectProbe() {
  const { dialect } = useDialect()
  return <p>{dialect.name}</p>
}

function NaarVenlo() {
  const navigate = useNavigate()
  return <button onClick={() => navigate('/venlo')}>naar venlo</button>
}

function renderApp(initialEntry) {
  return render(
    <AuthContext.Provider value={{ isBeheerderVan: () => false }}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <NaarVenlo />
        <Routes>
          <Route path="/:dialectSlug" element={<DialectProvider />}>
            <Route index element={<DialectProbe />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  )
}

describe('DialectProvider - stale-response-guard', () => {
  beforeEach(() => {
    for (const slug of Object.keys(resolvers)) delete resolvers[slug]
  })

  afterEach(() => {
    cleanup()
  })

  it('laadt een dialect en toont de naam (happy path)', async () => {
    renderApp('/kessels')

    expect(await screen.findByText('Laden…')).toBeTruthy()

    await act(async () => {
      resolvers.kessels({ data: { id: '1', slug: 'kessels', name: 'Kessels' } })
    })

    expect(await screen.findByText('Kessels')).toBeTruthy()
  })

  it('negeert een laat binnenkomende reactie van een verlaten slug', async () => {
    renderApp('/kessels')

    expect(await screen.findByText('Laden…')).toBeTruthy()

    act(() => {
      screen.getByRole('button', { name: 'naar venlo' }).click()
    })

    await waitFor(() => expect(resolvers.venlo).toBeTruthy())

    await act(async () => {
      resolvers.venlo({ data: { id: '2', slug: 'venlo', name: 'Venloos' } })
    })

    expect(await screen.findByText('Venloos')).toBeTruthy()

    // De trage kessels-response komt nu pas binnen: moet genegeerd worden.
    await act(async () => {
      resolvers.kessels({ data: { id: '1', slug: 'kessels', name: 'Kessels' } })
    })

    expect(screen.getByText('Venloos')).toBeTruthy()
    expect(screen.queryByText('Kessels')).toBeNull()
    expect(screen.queryByText('Laden…')).toBeNull()
  })
})
