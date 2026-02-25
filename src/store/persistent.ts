import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createCustomStorage } from './utils'

interface PersistentStoreState {
  values: Record<string, unknown>
  setValue: (key: string, value: unknown) => void
}

export const usePersistentStore = create<PersistentStoreState>()(
  persist(
    (set) => ({
      values: {},
      setValue: (key, value) =>
        set((state) => ({ values: { ...state.values, [key]: value } })),
    }),
    {
      name: 'persistentStore',
      storage: createCustomStorage<PersistentStoreState>(),
    }
  )
)
