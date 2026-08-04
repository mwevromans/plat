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
  // data-testid: de dialectnaam staat inmiddels ook in de header-chip, dus
  // zoeken op tekst alleen zou dubbel matchen.
  return <p data-testid="dialect-probe">{dialect.name}</p>
}

function NaarVenlo() {
  const navigate = useNavigate()
  return <button onClick={() => navigate('/venlo')}>naar venlo</button>
}

function renderApp(initialEntry) {
  return render(
    <AuthContext.Provider value={{ isBeheerderVan: () => false, user: null, uitloggen: vi.fn(), isPlatformAdmin: false }}>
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

    expect(await screen.findByTestId('dialect-probe')).toHaveProperty('textContent', 'Kessels')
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

    expect(await screen.findByTestId('dialect-probe')).toHaveProperty('textContent', 'Venloos')

    // De trage kessels-response komt nu pas binnen: moet genegeerd worden.
    await act(async () => {
      resolvers.kessels({ data: { id: '1', slug: 'kessels', name: 'Kessels' } })
    })

    expect(screen.getByTestId('dialect-probe')).toHaveProperty('textContent', 'Venloos')
    expect(screen.queryByText('Laden…')).toBeNull()
  })
})
