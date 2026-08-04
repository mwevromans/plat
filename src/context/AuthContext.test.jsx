import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act, waitFor, cleanup } from '@testing-library/react'
import { AuthProvider } from './AuthContext'
import { useAuth } from './useAuth'

const { resolvers, authChangeCallback } = vi.hoisted(() => ({
  resolvers: {},
  authChangeCallback: { huidige: null },
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn((callback) => {
        authChangeCallback.huidige = callback
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      }),
    },
  },
}))

vi.mock('../lib/rechten', () => ({
  getBeheerrechten: vi.fn(
    (userId) => new Promise((resolve) => { resolvers[userId] = resolve })
  ),
}))

import { supabase } from '../lib/supabase'
import { getBeheerrechten } from '../lib/rechten'

function Probe() {
  const { isBeheerderVan } = useAuth()
  return <p>{isBeheerderVan('dialect-a') ? 'beheerder' : 'geen-beheerder'}</p>
}

function RechtenLadenProbe() {
  const { rechtenLaden } = useAuth()
  return <p>{rechtenLaden ? 'rechten-laden' : 'rechten-klaar'}</p>
}

describe('AuthProvider - stale-rechten-guard bij uitloggen', () => {
  beforeEach(() => {
    for (const key of Object.keys(resolvers)) delete resolvers[key]
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'user-a' } } },
    })
  })

  afterEach(() => {
    cleanup()
  })

  it('negeert een laat binnenkomende rechten-response van een gebruiker die al is uitgelogd', async () => {
    render(<AuthProvider><Probe /></AuthProvider>)

    // rechten-laad voor user-a is gestart, maar nog niet binnen
    await waitFor(() => expect(resolvers['user-a']).toBeTruthy())

    // gebruiker logt uit vóórdat de rechten van user-a binnenkomen
    act(() => {
      authChangeCallback.huidige('SIGNED_OUT', null)
    })

    expect(await screen.findByText('geen-beheerder')).toBeTruthy()

    // de trage response voor user-a komt nu pas binnen: moet genegeerd worden
    await act(async () => {
      resolvers['user-a']({ beheerderVan: ['dialect-a'], isPlatformAdmin: false })
    })

    expect(screen.getByText('geen-beheerder')).toBeTruthy()
  })
})

describe('AuthProvider - rechten-refresh bij focus', () => {
  let nu

  beforeEach(() => {
    for (const key of Object.keys(resolvers)) delete resolvers[key]
    getBeheerrechten.mockClear()
    nu = 1_000_000
    vi.spyOn(Date, 'now').mockImplementation(() => nu)
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'user-a' } } },
    })
  })

  afterEach(() => {
    Date.now.mockRestore()
    cleanup()
  })

  it('haalt de rechten opnieuw op bij venster-focus, zodat een verse beheerder de Beheer-tab zonder herladen ziet', async () => {
    render(<AuthProvider><Probe /></AuthProvider>)

    await waitFor(() => expect(resolvers['user-a']).toBeTruthy())
    await act(async () => {
      resolvers['user-a']({ beheerderVan: [], isPlatformAdmin: false })
    })
    expect(screen.getByText('geen-beheerder')).toBeTruthy()

    // ruim na de throttle-periode krijgt het venster weer focus
    nu += 61_000
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })

    await waitFor(() => expect(getBeheerrechten).toHaveBeenCalledTimes(2))
    await act(async () => {
      resolvers['user-a']({ beheerderVan: ['dialect-a'], isPlatformAdmin: false })
    })
    expect(screen.getByText('beheerder')).toBeTruthy()
  })

  it('refresht niet vaker dan eens per minuut', async () => {
    render(<AuthProvider><Probe /></AuthProvider>)

    await waitFor(() => expect(resolvers['user-a']).toBeTruthy())
    await act(async () => {
      resolvers['user-a']({ beheerderVan: [], isPlatformAdmin: false })
    })

    nu += 30_000 // binnen de throttle-periode
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })

    expect(getBeheerrechten).toHaveBeenCalledTimes(1)
  })
})

describe('AuthProvider - rechtenLaden', () => {
  beforeEach(() => {
    for (const key of Object.keys(resolvers)) delete resolvers[key]
  })

  afterEach(() => {
    cleanup()
  })

  it('is true zolang getBeheerrechten in flight is, en false zodra de rechten binnen zijn', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'user-a' } } },
    })

    render(<AuthProvider><RechtenLadenProbe /></AuthProvider>)

    expect(await screen.findByText('rechten-laden')).toBeTruthy()

    await act(async () => {
      resolvers['user-a']({ beheerderVan: [], isPlatformAdmin: false })
    })

    expect(screen.getByText('rechten-klaar')).toBeTruthy()
  })

  it('is false zonder ingelogde gebruiker', async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } })

    render(<AuthProvider><RechtenLadenProbe /></AuthProvider>)

    expect(await screen.findByText('rechten-klaar')).toBeTruthy()
  })
})
