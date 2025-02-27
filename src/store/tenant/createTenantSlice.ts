import { StateCreator } from 'zustand'
import { TTenant } from '@/api/tenant'

export type TTenantStore = {
  tenant: TTenant | null
}

const initialTenantStoreState = {
  tenant: null,
}

export const createTenantStore: StateCreator<TTenantStore> = () => ({
  ...initialTenantStoreState,
})
