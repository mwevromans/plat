import { createContext, useContext } from 'react'

export const DialectContext = createContext(null)

/** @returns {{ dialect: { id: string, slug: string, name: string, region: string|null } }} */
export function useDialect() {
  return useContext(DialectContext)
}
