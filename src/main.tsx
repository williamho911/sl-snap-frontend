import { StrictMode, useEffect } from 'react'
import ReactDOM from 'react-dom/client'

import { AxiosError } from 'axios'
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import posthog from 'posthog-js'
import { PostHogProvider } from '@posthog/react'

import { UploadRecoveryService } from '@/services/upload-recovery'
import { handleServerError } from '@/utils/handle-server-error'
import { toast } from '@/hooks/use-toast'
import { ErrorBoundary } from '@/components/ui/error-boundary'
import { TenantValidator } from '@/components/tenant'
import { ThemeProvider } from './context/theme-context'
import { routeTree } from './routeTree.gen'

import './index.css'

// PostHog analytics
posthog.init(import.meta.env.VITE_PUBLIC_POSTHOG_KEY, {
  api_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
  defaults: '2026-01-30',
  autocapture: true,
})

// Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // eslint-disable-next-line no-console
        if (import.meta.env.DEV) console.log({ failureCount, error })

        if (failureCount >= 0 && import.meta.env.DEV) return false
        if (failureCount > 3 && import.meta.env.PROD) return false

        return !(
          error instanceof AxiosError &&
          [401, 403].includes(error.response?.status ?? 0)
        )
      },
      refetchOnWindowFocus: false, // Disable window focus refetching to prevent chart resets
      refetchOnMount: false, // Prevent refetch on component mount
      staleTime: 5 * 60 * 1000, // 5 minutes - increased from 10s to prevent frequent refreshes
      gcTime: 10 * 60 * 1000, // 10 minutes - how long to keep unused data in cache
    },
    mutations: {
      onError: (error) => {
        handleServerError(error)

        if (error instanceof AxiosError) {
          if (error.response?.status === 304) {
            toast({
              variant: 'destructive',
              title: 'Content not modified!',
            })
          }
        }
      },
    },
  },
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof AxiosError) {
        if (error.response?.status === 401) {
          toast({
            variant: 'destructive',
            title: 'Session expired!',
          })
          // useAuthStore.getState?.().auth.reset()
          // const redirect = `${router.history.location.href}`
          // router.navigate({ to: '/sign-in', search: { redirect } })
        }
        if (error.response?.status === 500) {
          toast({
            variant: 'destructive',
            title: 'Internal Server Error!',
          })
          //router.navigate({ to: '/500' })
        }
        if (error.response?.status === 403) {
          // router.navigate("/forbidden", { replace: true });
        }
      }
    },
  }),
})

// Router
const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: false,
  defaultPreloadStaleTime: 30_000,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// App
function App() {
  useEffect(() => {
    UploadRecoveryService.initialize()
  }, [])

  return <RouterProvider router={router} />
}

// Render
const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <ErrorBoundary level='app' name='Application'>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider defaultTheme='light' storageKey='ui-theme'>
            <TenantValidator>
              <PostHogProvider client={posthog}>
                <App />
              </PostHogProvider>
            </TenantValidator>
          </ThemeProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>
  )
}
