import { useEffect } from 'react'
import { useStore } from '@/store/store'

/**
 * Hook to restore auth session from URL hash when switching tenants/subdomains.
 *
 * When a user switches tenants, the auth tokens are passed via URL hash
 * (e.g., #auth=base64EncodedData) to preserve the session across subdomains.
 *
 * This hook should be called early in the app initialization (e.g., in TenantValidator).
 */
export function useAuthTransfer() {
  const updateAuthStore = useStore((state) => state.updateAuthStore)

  useEffect(() => {
    const hash = window.location.hash

    // Check if there's auth data in the URL hash
    if (hash.startsWith('#auth=')) {
      try {
        const encodedAuth = hash.substring(6) // Remove '#auth='
        const authDataJson = atob(decodeURIComponent(encodedAuth))
        const authData = JSON.parse(authDataJson)

        // Validate that we have the required fields
        if (authData.accessToken && authData.refreshToken && authData.user) {
          // Restore the auth session to the store
          updateAuthStore({
            accessToken: authData.accessToken,
            refreshToken: authData.refreshToken,
            expiresAt: authData.expiresAt,
            user: authData.user,
          })

          // Clear the hash from URL without triggering a page reload
          // This prevents the auth data from being exposed in browser history
          window.history.replaceState(
            null,
            '',
            window.location.pathname + window.location.search
          )
        }
      } catch (error) {
        console.error('Failed to restore auth session from URL:', error)
        // Clear invalid hash
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search
        )
      }
    }
  }, [updateAuthStore])
}
