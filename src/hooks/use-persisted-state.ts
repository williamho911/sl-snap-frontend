import { useCallback } from 'react'
import { usePersistentStore } from '@/store/persistent'

/**
 * Generic hook for persisting any value to localStorage via Zustand.
 * State is shared across all components that use the same key — updating
 * it in one place re-renders all subscribers automatically.
 *
 * @param key     Unique storage key (use a namespaced string, e.g. `'agent-selected-datasets'`)
 * @param defaultValue  Returned when no persisted value exists for the key yet
 */
export function usePersistedState<T>(
  key: string,
  defaultValue: T,
): [T, (value: T | ((prev: T) => T)) => void] {
  const value = usePersistentStore((state) =>
    key in state.values ? (state.values[key] as T) : defaultValue
  )
  const setValue = usePersistentStore((state) => state.setValue)

  const set = useCallback(
    (v: T | ((prev: T) => T)) => {
      if (typeof v === 'function') {
        // Read the latest value directly from the store (not the render-time closure)
        // so rapid/concurrent updates don't silently drop each other.
        const latest = (usePersistentStore.getState().values[key] as T | undefined) ?? defaultValue
        setValue(key, (v as (prev: T) => T)(latest))
      } else {
        setValue(key, v)
      }
    },
    [key, defaultValue, setValue]
  )

  return [value, set]
}

/**
 * Persists the user's selected datasets for the Agent page.
 * Stored under the key `'agent-selected-datasets'` in localStorage.
 */
export function usePersistedSelectedDatasets() {
  return usePersistedState<string[]>('agent-selected-datasets', [])
}
