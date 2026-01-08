import { StateCreator } from 'zustand'
import { TTenant } from '@/api/tenant'

export type TTenantStore = {
  tenant: TTenant | null
  setTenant: (tenant: TTenant | null) => void
  clearTenant: () => void
}

const initialTenantStoreState = {
  tenant: null,
}

export const createTenantStore: StateCreator<TTenantStore> = (set) => ({
  ...initialTenantStoreState,
  setTenant: (tenant) => set({ tenant }),
  clearTenant: () => set({ tenant: null }),
})
