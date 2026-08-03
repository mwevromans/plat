import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** @returns {{ user: object|null, session: object|null, laden: boolean, uitloggen: () => Promise<void>, beheerderVan: string[], isPlatformAdmin: boolean, isBeheerderVan: (dialectId: string) => boolean }} */
export function useAuth() {
  return useContext(AuthContext)
}
