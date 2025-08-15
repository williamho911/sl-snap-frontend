import { useState, useCallback, useRef } from 'react'
import { ChatRequest, AmaMessage } from './ama.types'

// Throttle function to reduce update frequency
function throttle<T extends (...args: any[]) => any>(func: T, limit: number): T {
  let inThrottle: boolean
  return function(this: any, ...args: any[]) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  } as T
}


export interface StreamingChunk {
  type: 'status' | 'thinking' | 'response' | 'complete' | 'error'
  content?: string
  message?: string
  error?: string
  dataset_rows?: number
  processingTime?: number
}

export interface UseStreamingChatOptions {
  onThinking?: (content: string) => void
  onResponse?: (content: string) => void
  onComplete?: (processingTime: number) => void
  onError?: (error: string) => void
}

export function useStreamingChat(options: UseStreamingChatOptions = {}) {
  const [isStreaming, setIsStreaming] = useState(false)
  const [currentThinking, setCurrentThinking] = useState('')
  const [currentResponse, setCurrentResponse] = useState('')
  const [finalThinking, setFinalThinking] = useState('')
  const [finalResponse, setFinalResponse] = useState('')
  const abortController = useRef<AbortController | null>(null)

  const streamChat = useCallback(async (request: ChatRequest) => {
    if (isStreaming) {
      abortController.current?.abort()
    }

    abortController.current = new AbortController()
    setIsStreaming(true)
    setCurrentThinking('')
    setCurrentResponse('')
    setFinalThinking('')
    setFinalResponse('')

    try {
      // Use the POC API directly for streaming
      const response = await fetch('http://localhost:8502/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer cmrs2024',
        },
        body: JSON.stringify({
          question: request.question,
          history: request.history || [],
          model: request.model,
          responseFormat: request.responseFormat,
          context: request.context,
          tenantId: 'test-tenant',
          userId: 'test-user',
        }),
        signal: abortController.current.signal,
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('Response body is not readable')
      }

      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()

        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        
        // Keep the last incomplete line in the buffer
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const chunk: StreamingChunk = JSON.parse(line.substring(6))
              
              switch (chunk.type) {
                case 'status':
                  console.log(`Status: ${chunk.message}`)
                  if (chunk.dataset_rows) {
                    console.log(`Dataset rows: ${chunk.dataset_rows}`)
                  }
                  break
                  
                case 'thinking':
                  if (chunk.content) {
                    console.log(`🧠 Frontend received thinking: ${chunk.content.length} chars`)
                    setCurrentThinking(chunk.content)
                    setFinalThinking(chunk.content) // Also update final thinking as we receive chunks
                    options.onThinking?.(chunk.content)
                  }
                  break
                  
                case 'response':
                  if (chunk.content) {
                    console.log(`💬 Frontend received response: ${chunk.content.length} chars`)
                    setCurrentResponse(chunk.content)
                    setFinalResponse(chunk.content) // Also update final response as we receive chunks
                    options.onResponse?.(chunk.content)
                  }
                  break
                  
                case 'complete':
                  console.log('🎉 Streaming completed, final thinking and response captured')
                  if (chunk.processingTime) {
                    options.onComplete?.(chunk.processingTime)
                  }
                  break
                  
                case 'error':
                  if (chunk.error) {
                    options.onError?.(chunk.error)
                    throw new Error(chunk.error)
                  }
                  break
              }
            } catch (parseError) {
              console.warn('Failed to parse streaming chunk:', parseError)
            }
          }
        }
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Streaming error:', error)
        options.onError?.(error.message)
      }
    } finally {
      setIsStreaming(false)
    }
  }, [isStreaming, options])

  const stopStreaming = useCallback(() => {
    abortController.current?.abort()
    setIsStreaming(false)
  }, [])

  return {
    streamChat,
    stopStreaming,
    isStreaming,
    currentThinking,
    currentResponse,
    finalThinking,
    finalResponse,
  }
}