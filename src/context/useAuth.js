import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** @returns {{ user: object|null, session: object|null, laden: boolean, uitloggen: () => Promise<void> }} */
export function useAuth() {
  return useContext(AuthContext)
}
