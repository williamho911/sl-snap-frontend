import { assign } from 'radash'
import { type StateCreator } from 'zustand'
import { TTenant } from '@/api/tenant'
import { TUser, TUserToken } from '@/api/user'

export type TAuthStoreState = {
  user: TUser | null
  tenant: TTenant | null
} & Partial<TUserToken>

export type TAuthStoreActions = {
  updateCurrentUser: (payload: RecursivePartial<TUserToken>) => void
  updateAuthStore: (payload: RecursivePartial<TUserToken>) => void
  resetAuthStore: () => void
}

const initialAuthStoreState: TAuthStoreState = {
  user: null,
  tenant: null,
  accessToken: undefined,
  refreshToken: undefined,
  expiresAt: undefined,
}

export type TAuthStore = TAuthStoreState & TAuthStoreActions

export const createAuthStore: StateCreator<TAuthStore> = (set) => ({
  ...initialAuthStoreState,
  updateCurrentUser: (payload) => set((state) => assign(state, payload)),
  updateAuthStore: (payload) => set((state) => assign(state, payload)),
  resetAuthStore: () => set(() => initialAuthStoreState),
})
