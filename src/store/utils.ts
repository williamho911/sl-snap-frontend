import { StoreApi, UseBoundStore } from 'zustand'
import { PersistStorage } from 'zustand/middleware'

// Improve the type helper to work with specific state
type WithSelectors<S> = S extends { getState: () => infer T }
  ? S & {
      use: {
        [K in keyof T]: () => T[K]
      }
    }
  : never
export const createSelectors = <S extends UseBoundStore<StoreApi<object>>>(
  _store: S & { getState: () => object }
) => {
  const store = _store as WithSelectors<typeof _store>
  store.use = {}

  const states = Object.keys(store.getState())
  for (const key of states) {
    ;(store.use as Record<string, () => unknown>)[key] = () =>
      store((state) => state[key as keyof typeof state])
  }

  return store as WithSelectors<typeof _store>
}

export const createCustomStorage = <T>(): PersistStorage<T> => ({
  getItem: (name) => {
    try {
      const str = localStorage.getItem(name)
      if (!str) return null
      return JSON.parse(str)
    } catch {
      localStorage.removeItem(name)
      return null
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, JSON.stringify(value))
    } catch {
      // Storage full or unavailable — silently ignore
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      // Storage unavailable — silently ignore
    }
  },
})
