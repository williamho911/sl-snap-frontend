import { ChatRequest } from './ama.types'

export interface StreamingThinkingCallbacks {
  onThinkingTitle?: (title: string) => void
  onComplete?: (data: { processingTime?: number; thoughts?: number; answers?: number }) => void
  onError?: (error: string) => void
}

export const useStreamingThinking = () => {
  const startStreaming = (
    request: ChatRequest,
    callbacks: StreamingThinkingCallbacks
  ) => {
    // Simple cleanup function
    const cleanup = () => {
      console.log('Cleanup called')
    }

    // Simulate streaming with timeouts for testing
    console.log('Starting thinking stream simulation with request:', request)
    
    // Simulate some thinking titles
    setTimeout(() => {
      callbacks.onThinkingTitle?.('Understanding the request...')
    }, 500)
    
    setTimeout(() => {
      callbacks.onThinkingTitle?.('Analyzing data...')
    }, 1500)
    
    setTimeout(() => {
      callbacks.onThinkingTitle?.('Generating response...')
    }, 2500)
    
    setTimeout(() => {
      callbacks.onComplete?.({ processingTime: 3000 })
    }, 3500)

    return cleanup
  }

  return { startStreaming }
}