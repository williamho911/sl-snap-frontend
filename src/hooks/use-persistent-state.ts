import { useState, useEffect, useCallback } from 'react'

/**
 * Custom hook that provides persistent state using localStorage or sessionStorage
 * State is automatically saved and restored when the component mounts
 */
export function usePersistentState<T>(
  key: string,
  defaultValue: T,
  storage: 'local' | 'session' = 'local'
): [T, (value: T | ((prev: T) => T)) => void] {
  const storageObject = storage === 'local' ? localStorage : sessionStorage

  const [state, setState] = useState<T>(() => {
    try {
      const item = storageObject.getItem(key)
      return item ? JSON.parse(item) : defaultValue
    } catch (error) {
      console.warn(`Failed to parse persisted state for key ${key}:`, error)
      return defaultValue
    }
  })

  const setPersistentState = useCallback((value: T | ((prev: T) => T)) => {
    setState((prevState) => {
      const newState = typeof value === 'function' ? (value as (prev: T) => T)(prevState) : value
      
      try {
        storageObject.setItem(key, JSON.stringify(newState))
      } catch (error) {
        console.warn(`Failed to persist state for key ${key}:`, error)
      }
      
      return newState
    })
  }, [key, storageObject])

  // Initial persistence on mount (in case defaultValue changed)
  useEffect(() => {
    try {
      const item = storageObject.getItem(key)
      if (!item) {
        storageObject.setItem(key, JSON.stringify(state))
      }
    } catch (error) {
      console.warn(`Failed to initialize persistent state for key ${key}:`, error)
    }
  }, []) // Only run once on mount

  return [state, setPersistentState]
}

/**
 * Hook specifically for filter state persistence
 */
export interface FilterState {
  selectedDataset: string
  selectedSentiments: string[]
  selectedCategories: string[]
  selectedProducts: string[]
  selectedBrands: string[]
  timeRange: string
  selectedAnswerStyle: string
  selectedWorkerOption: string
}

export function usePersistentFilters(defaultFilters: FilterState) {
  return usePersistentState('ama-filters', defaultFilters, 'local')
}