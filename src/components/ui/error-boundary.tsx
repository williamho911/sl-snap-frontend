import React from 'react'
import { cn } from '@/lib/utils'

interface ErrorBoundaryProps {
  children: React.ReactNode
  /** Determines the fallback UI style */
  level?: 'app' | 'feature' | 'component'
  /** Custom fallback to render instead of default UI */
  fallback?: React.ReactNode
  /** Called when an error is caught */
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
  /** Label shown in the error UI to describe what failed */
  name?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

/**
 * Reusable React error boundary with three fallback levels:
 * - app: full-page crash screen with reload button
 * - feature: section-level error with retry button
 * - component: compact inline error with retry button
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error(
        `[ErrorBoundary${this.props.name ? `:${this.props.name}` : ''}]`,
        error,
        errorInfo
      )
    }
    this.props.onError?.(error, errorInfo)
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  private handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    if (this.props.fallback) {
      return this.props.fallback
    }

    const level = this.props.level ?? 'component'
    const name = this.props.name ?? 'This section'
    const errorMessage =
      import.meta.env.DEV && this.state.error
        ? this.state.error.message
        : undefined

    if (level === 'app') {
      return <AppFallback onReload={this.handleReload} error={errorMessage} />
    }

    if (level === 'feature') {
      return (
        <FeatureFallback
          name={name}
          onRetry={this.handleRetry}
          error={errorMessage}
        />
      )
    }

    return (
      <ComponentFallback
        name={name}
        onRetry={this.handleRetry}
        error={errorMessage}
      />
    )
  }
}

/* ── Fallback UIs ───────────────────────────────────────────── */

function AppFallback({
  onReload,
  error,
}: {
  onReload: () => void
  error?: string
}) {
  return (
    <div className='flex min-h-screen items-center justify-center bg-background p-6'>
      <div className='max-w-md text-center'>
        <div className='mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10'>
          <svg
            className='h-6 w-6 text-destructive'
            fill='none'
            viewBox='0 0 24 24'
            strokeWidth={1.5}
            stroke='currentColor'
          >
            <path
              strokeLinecap='round'
              strokeLinejoin='round'
              d='M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z'
            />
          </svg>
        </div>
        <h1 className='mb-2 text-lg font-semibold text-foreground'>
          Something went wrong
        </h1>
        <p className='mb-4 text-sm text-muted-foreground'>
          An unexpected error occurred. Please reload the page to try again.
        </p>
        {error && (
          <pre className='mb-4 max-h-24 overflow-auto rounded-md bg-muted p-3 text-left text-xs text-muted-foreground'>
            {error}
          </pre>
        )}
        <button
          onClick={onReload}
          className='inline-flex h-9 items-center justify-center rounded-md bg-primary-700 px-4 text-sm font-medium text-primary-foreground shadow hover:bg-primary-600'
        >
          Reload page
        </button>
      </div>
    </div>
  )
}

function FeatureFallback({
  name,
  onRetry,
  error,
}: {
  name: string
  onRetry: () => void
  error?: string
}) {
  return (
    <div className='flex min-h-[200px] items-center justify-center rounded-xl border border-destructive/20 bg-destructive/5 p-6'>
      <div className='max-w-sm text-center'>
        <div className='mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10'>
          <svg
            className='h-5 w-5 text-destructive'
            fill='none'
            viewBox='0 0 24 24'
            strokeWidth={1.5}
            stroke='currentColor'
          >
            <path
              strokeLinecap='round'
              strokeLinejoin='round'
              d='M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z'
            />
          </svg>
        </div>
        <h3 className='mb-1 text-sm font-semibold text-foreground'>
          {name} failed to load
        </h3>
        <p className='mb-3 text-xs text-muted-foreground'>
          An error occurred while rendering this section.
        </p>
        {error && (
          <pre className='mb-3 max-h-16 overflow-auto rounded-md bg-muted p-2 text-left text-xs text-muted-foreground'>
            {error}
          </pre>
        )}
        <button
          onClick={onRetry}
          className='inline-flex h-8 items-center justify-center rounded-md border border-input bg-background px-3 text-xs font-medium shadow-sm hover:bg-accent hover:text-accent-foreground'
        >
          Try again
        </button>
      </div>
    </div>
  )
}

function ComponentFallback({
  name,
  onRetry,
  error,
}: {
  name: string
  onRetry: () => void
  error?: string
}) {
  return (
    <div className='rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3'>
      <div className='flex items-center gap-2'>
        <svg
          className='h-4 w-4 shrink-0 text-destructive'
          fill='none'
          viewBox='0 0 24 24'
          strokeWidth={1.5}
          stroke='currentColor'
        >
          <path
            strokeLinecap='round'
            strokeLinejoin='round'
            d='M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z'
          />
        </svg>
        <span className='text-xs text-foreground'>
          {name} could not be displayed.
        </span>
        <button
          onClick={onRetry}
          className='ml-auto text-xs font-medium text-primary-700 underline-offset-2 hover:underline'
        >
          Retry
        </button>
      </div>
      {error && (
        <pre className='mt-2 max-h-12 overflow-auto text-xs text-muted-foreground'>
          {error}
        </pre>
      )}
    </div>
  )
}
