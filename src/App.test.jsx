import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('rendert de app-naam', () => {
    render(<App />)
    expect(screen.getByText('Plat!')).toBeTruthy()
  })
})
