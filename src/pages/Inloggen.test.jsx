import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import Inloggen from './Inloggen'

vi.mock('../lib/supabase', () => ({
  supabase: { auth: { signInWithOtp: vi.fn() } },
}))

import { supabase } from '../lib/supabase'

function deferred() {
  let resolve
  const promise = new Promise((r) => { resolve = r })
  return { promise, resolve }
}

async function verstuurEersteLink(email = 'jan@voorbeeld.nl') {
  fireEvent.change(screen.getByLabelText('E-mailadres'), { target: { value: email } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Stuur me de link' }))
  })
}

describe('Inloggen — resend-gedrag', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    supabase.auth.signInWithOtp.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('toont een foutregel en blijft op "Kiek in dien mail" als opnieuw sturen mislukt', async () => {
    supabase.auth.signInWithOtp.mockResolvedValueOnce({ error: null })
    render(<Inloggen />)
    await verstuurEersteLink()

    expect(screen.getByText('Kiek in dien mail')).toBeTruthy()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30000)
    })

    supabase.auth.signInWithOtp.mockResolvedValueOnce({ error: new Error('mislukt') })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Opnieuw sturen' }))
    })

    expect(screen.getByText('Opnieuw sturen mislukt, probeer het later nog eens.')).toBeTruthy()
    expect(screen.getByText('Kiek in dien mail')).toBeTruthy()
  })

  it('negeert een laat binnenkomende "opnieuw sturen"-respons nadat de gebruiker al "Ander e-mailadres" koos', async () => {
    supabase.auth.signInWithOtp.mockResolvedValueOnce({ error: null })
    render(<Inloggen />)
    await verstuurEersteLink()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30000)
    })

    const traag = deferred()
    supabase.auth.signInWithOtp.mockReturnValueOnce(traag.promise)

    fireEvent.click(screen.getByRole('button', { name: 'Opnieuw sturen' }))

    // Gebruiker wisselt van e-mailadres vóórdat de trage "opnieuw sturen"-call terugkomt.
    fireEvent.click(screen.getByRole('button', { name: 'Ander e-mailadres' }))
    expect(screen.getByText('Doe mit')).toBeTruthy()

    // De late (succesvolle) respons komt nu pas binnen — mag de UI niet terugflippen.
    await act(async () => {
      traag.resolve({ error: null })
    })

    expect(screen.getByText('Doe mit')).toBeTruthy()
    expect(screen.queryByText('Kiek in dien mail')).toBeNull()
  })
})
