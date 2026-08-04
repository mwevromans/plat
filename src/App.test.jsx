import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('./lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [] }),
    }),
  },
}))

import App from './App'

describe('App', () => {
  it('rendert de laag met app-naam op de homepagina', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    )
    // Woordmerk splitst "Plat" en "!" over twee elementen; de accessible-name-
    // berekening voegt daar een spatie tussen ("Plat !"), vandaar de regex.
    expect(await screen.findByRole('link', { name: /^Plat\s*!$/ })).toBeTruthy()
  })
})
