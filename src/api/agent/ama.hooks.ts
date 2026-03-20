import { useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { amaApiService } from './ama.service'
import {
  AskQuestionRequest,
  ChatRequest,
  AmaResponse,
  EnhancedChatResponse,
  ModelsResponse,
  ResponseFormatsResponse,
  DatasetsResponse,
  ChartFilters,
  DatasetChartsResponse
} from './ama.types'

export const AMA_MODELS_QUERY_KEY = 'ama-models'
export const AMA_RESPONSE_FORMATS_QUERY_KEY = 'ama-response-formats'
export const AMA_DATASETS_QUERY_KEY = 'ama-datasets'

// Commented out - using hardcoded model options from AmaModelProvider enum instead
// export const useAmaModelsQuery = () => {
//   return useQuery<ModelsResponse>({
//     queryKey: [AMA_MODELS_QUERY_KEY],
//     queryFn: () => amaApiService.getAvailableModels(),
//     staleTime: 5 * 60 * 1000, // 5 minutes
//   })
// }

export const useAmaResponseFormatsQuery = () => {
  return useQuery<ResponseFormatsResponse>({
    queryKey: [AMA_RESPONSE_FORMATS_QUERY_KEY],
    queryFn: () => amaApiService.getResponseFormats(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export const useAmaDatasetsQuery = () => {
  return useQuery<DatasetsResponse>({
    queryKey: [AMA_DATASETS_QUERY_KEY],
    queryFn: () => amaApiService.getAvailableDatasets(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export const useAskQuestionMutation = () => {
  const queryClient = useQueryClient()

  return useMutation<AmaResponse, Error, AskQuestionRequest>({
    mutationFn: (request: AskQuestionRequest) => amaApiService.askQuestion(request),
    onSuccess: () => {
      // Optionally invalidate related queries
    },
  })
}

export const useChatMutation = () => {
  const queryClient = useQueryClient()

  return useMutation<AmaResponse, Error, ChatRequest>({
    mutationFn: (request: ChatRequest) => amaApiService.chat(request),
    onSuccess: () => {
      // Optionally invalidate related queries
    },
  })
}

export const useEnhancedChatMutation = () => {
  const queryClient = useQueryClient()

  return useMutation<EnhancedChatResponse, Error, ChatRequest>({
    mutationFn: (request: ChatRequest) => amaApiService.chatEnhanced(request),
    onSuccess: () => {
      // Optionally invalidate related queries
    },
  })
}

export const useThinkingMutation = () => {
  const queryClient = useQueryClient()

  return useMutation<{ success: boolean; thinking?: string; error?: string; processingTime?: number; model?: string }, Error, ChatRequest>({
    mutationFn: (request: ChatRequest) => amaApiService.getThinking(request),
    onSuccess: () => {
      // Optionally invalidate related queries
    },
  })
}

export const useGenerateSummaryMutation = () => {
  const queryClient = useQueryClient()

  return useMutation<
    { success: boolean; header?: string; footer?: string; error?: string; processingTime?: number; model?: string },
    Error,
    { answersData: string; originalQuery: string; model: string }
  >({
    mutationFn: (request) => amaApiService.generateSummary(request),
    onSuccess: () => {
      // Optionally invalidate related queries
    },
  })
}

export const useGenerateStructuredTextMutation = () => {
  const queryClient = useQueryClient()

  return useMutation<
    { success: boolean; text?: string; error?: string; processingTime?: number; model?: string },
    Error,
    { header: string; footer: string; answersData: string; model: string }
  >({
    mutationFn: (request) => amaApiService.generateStructuredText(request),
    onSuccess: () => {
      // Optionally invalidate related queries
    },
  })
}

export const useDatasetChartsQuery = (filters: ChartFilters, options?: any) => {
  return useQuery<DatasetChartsResponse>({
    queryKey: ['dataset-charts', filters],
    queryFn: async () => {
      const result = await amaApiService.getDatasetCharts(filters)

      return result
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    ...options,
  })
}

export const useUIDLookupQuery = (uids: string[], dataset: string, options?: any) => {
  return useQuery({
    queryKey: ['uid-lookup', uids, dataset],
    queryFn: () => amaApiService.lookupUIDs(uids, dataset),
    enabled: uids.length > 0 && dataset.trim().length > 0,
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: 1,
    ...options,
  })
}

export const useDatasetFiltersQuery = (selectedDatasets?: string[], options?: any) => {
  return useQuery<{ sentiments: string[]; categories: string[]; products: string[]; brands: string[]; datasets: string[] }>({
    queryKey: ['dataset-filters', selectedDatasets || []],
    queryFn: async () => {
      // Pass selected datasets to scope filter options
      // When datasets are selected, only show categories/products/brands belonging to those datasets
      const result = await amaApiService.getDatasetFilters(selectedDatasets)

      // Note: Removed restrictive dataset filtering to show all datasets from API
      // Previously filtered to only CN_C25_* and HK_C25_* which excluded valid datasets

      // Note: Removed restrictive brand filtering to show all brands from API
      // Previously filtered to specific brands which excluded valid brand names like "SC or Standard Chartered"

      if (result.categories) {
        const excludedCategories = ["None", "Irrelevant"];
        result.categories = [...result.categories.filter(category => !excludedCategories.includes(category))]
      }

      if (result.products) {
        const excludedProducts = ["HASE Bank", "匯豐綜合理財戶口", "汇丰ONE平替攻略"];
        result.products = [...result.products.filter(product => !excludedProducts.includes(product))]
      }

      return result
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    ...options,
  })
}

// NEW STREAMLIT-STYLE HOOKS
export const useStreamlitStyleChatMutation = () => {
  const queryClient = useQueryClient()

  return useMutation<any, Error, ChatRequest>({
    mutationFn: (request: ChatRequest) => amaApiService.chatStreamlitStyle(request),
    onSuccess: () => {
      // Optionally invalidate related queries
      queryClient.invalidateQueries({ queryKey: [AMA_DATASETS_QUERY_KEY] })
    },
  })
}

export interface StreamlitStyleStreamingEvent {
  type: 'thinking_start' | 'segment_progress' | 'analysis_complete' | 'answer_start' | 'answer_complete' | 'error'
  message: string
  progress?: number
  total?: number
  data?: any
}

export interface StreamlitStyleStreamingCallbacks {
  onThinkingStart?: (message?: string) => void
  onThinkingUpdate?: (message: string) => void
  onThinkingComplete?: () => void
  onSegmentProgress?: (progress: number, total: number, message: string) => void
  onAnalysisComplete?: (message: string) => void
  onAnswerStart?: () => void
  onAnswerChunk?: (content: string) => void
  onAnswerComplete?: (data: any) => void
  onRawDataComplete?: (rawData: any) => void  // New callback for raw table data
  onChartData?: (charts: any[]) => void  // Called when analytics chart data arrives
  onCancelled?: () => void  // Called when query is cancelled
  onError?: (error: Error) => void
  onChatCreated?: (chatId: string) => void  // Called when a new chat is created
}

export const useStreamlitStyleStreaming = () => {
  // Store current query_id for cancellation - using useRef to persist across renders
  const currentQueryIdRef = useRef<string | null>(null)
  // Store cleanup function to close stream when cancelling
  const cleanupRef = useRef<() => void>(() => {})
  // Flag to prevent callbacks after cancellation
  const isCancelledRef = useRef(false)

  // Helper method to parse potentially malformed JSON in SSE events
  const parseStreamlitSSEEvent = (jsonStr: string): any => {
    try {
      // Try normal parsing first
      return JSON.parse(jsonStr)
    } catch (error) {

      // Try to fix common issues with large payloads
      try {
        // Remove any trailing commas before closing brackets/braces
        let cleaned = jsonStr.replace(/,(\s*[}\]])/g, '$1')

        // Fix unescaped quotes in string values (basic attempt)
        // This is a simplified approach - for production, you might need more sophisticated parsing
        cleaned = cleaned.replace(/("(?:[^"\\]|\\.)*")|"/g, (match, capture) => {
          return capture || '\\"'
        })

        return JSON.parse(cleaned)
      } catch (secondError) {
        // Try to extract just the type and basic info for recovery
        try {
          const typeMatch = jsonStr.match(/"type":\s*"([^"]*)"/)
          const messageMatch = jsonStr.match(/"message":\s*"([^"]*)"/)

          if (typeMatch) {
            const recoveredEvent: any = {
              type: typeMatch[1],
              message: messageMatch?.[1] || 'Data processing event',
              _recovered: true
            }

            // Try to extract progress info for segment_progress events
            if (typeMatch[1] === 'segment_progress') {
              const progressMatch = jsonStr.match(/"progress":\s*(\d+)/)
              const totalMatch = jsonStr.match(/"total":\s*(\d+)/)

              if (progressMatch && totalMatch) {
                recoveredEvent.progress = parseInt(progressMatch[1], 10)
                recoveredEvent.total = parseInt(totalMatch[1], 10)
              }
            }

            // For answer_complete events, try to recover data
            if (typeMatch[1] === 'answer_complete') {
              // Look for main_text in the malformed JSON
              const mainTextMatch = jsonStr.match(/"main_text":\s*"([^"]*(?:\\.[^"]*)*)"/)
              if (mainTextMatch) {
                recoveredEvent.data = {
                  main_text: mainTextMatch[1].replace(/\\"/g, '"'),
                  _recovered: true
                }
              }
            }

            return recoveredEvent
          }
        } catch (recoveryError) {
          console.error('🔧 Event recovery failed:', recoveryError)
        }

        // Last resort: return generic error event
        return {
          type: 'error',
          message: 'Failed to parse server event',
          _parseError: true
        }
      }
    }
  }

  const startStreaming = (request: ChatRequest, callbacks: StreamlitStyleStreamingCallbacks) => {
    let cleanup = () => { }

    // Reset cancelled flag for new stream
    isCancelledRef.current = false

    const startStream = async () => {
      try {
        // Check if already cancelled before starting
        if (isCancelledRef.current) return

        // Use the new Celery-based two-API approach (two-step process)
        const { query_id, chat_id } = await amaApiService.askUsingCelery(request)

        // Check if cancelled during API call
        if (isCancelledRef.current) return

        // If a new chat was created, notify the callback
        if (chat_id && callbacks.onChatCreated) {
          callbacks.onChatCreated(chat_id)
        }

        // Store query_id for potential cancellation
        currentQueryIdRef.current = query_id

        const response = await amaApiService.streamCeleryResults(query_id)

        // Check if cancelled during stream setup
        if (isCancelledRef.current) return

        if (!response.body) {
          callbacks.onError?.('No response body available')
          return
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()

        cleanup = () => {
          reader.cancel()
          reader.releaseLock()
        }
        // Store cleanup for external cancellation
        cleanupRef.current = cleanup

        const processStream = async () => {
          let buffer = '' // Buffer for incomplete JSON

          try {
            while (true) {
              // Check if cancelled before each read
              if (isCancelledRef.current) {
                console.log('🛑 Stream cancelled, stopping processing')
                return
              }

              const { done, value } = await reader.read()
              if (done) break

              // Check if cancelled after read
              if (isCancelledRef.current) return

              // Decode the chunk and add to buffer
              const chunk = decoder.decode(value, { stream: true })
              buffer += chunk

              // Process complete lines from buffer
              const lines = buffer.split('\n')
              // Keep the last line in buffer if it might be incomplete
              buffer = lines.pop() || ''

              for (const line of lines) {
                // Check if cancelled before processing each line
                if (isCancelledRef.current) return

                if (line.trim() === '') continue
                if (!line.startsWith('data: ')) continue

                const jsonStr = line.slice(6) // Remove "data: " prefix
                if (jsonStr.trim() === '') continue

                try {
                  const eventData = parseStreamlitSSEEvent(jsonStr)

                  // Helper to check if cancelled before each callback
                  const isCancelled = () => isCancelledRef.current

                  switch (eventData.type) {
                    case 'thinking_start':
                      if (!isCancelled()) callbacks.onThinkingStart?.(eventData.content || eventData.message || 'Starting analysis...')
                      break

                    case 'segment_progress':
                      if (!isCancelled()) callbacks.onSegmentProgress?.(
                        eventData.progress || 0,
                        eventData.total || 0,
                        eventData.content || eventData.message || `Processing segment ${eventData.progress}/${eventData.total}`
                      )
                      break

                    case 'status':
                      if (!isCancelled()) callbacks.onThinkingUpdate?.(eventData.content || eventData.message || 'Processing...')
                      break

                    case 'thinking_update':
                      if (!isCancelled()) callbacks.onThinkingUpdate?.(eventData.content || eventData.message || 'Processing...')
                      break

                    case 'thinking_complete':
                      if (!isCancelled()) callbacks.onThinkingComplete?.()
                      break

                    case 'analysis_complete':
                      if (!isCancelled()) callbacks.onAnalysisComplete?.(eventData.content || eventData.message || 'Analysis complete')
                      break

                    case 'answer_start':
                      if (!isCancelled()) callbacks.onAnswerStart?.()
                      break

                    case 'answer_chunk':
                      if (!isCancelled()) callbacks.onAnswerChunk?.(eventData.content || '')
                      break

                    case 'raw_data_chunk':
                      break

                    case 'raw_data_complete':
                      if (isCancelled()) break
                      // Backend sends raw data in the content field as JSON string
                      if (eventData.content) {
                        try {
                          let rawDataItems = []

                          // Parse the JSON string from content field
                          if (typeof eventData.content === 'string') {
                            rawDataItems = JSON.parse(eventData.content)
                          } else if (Array.isArray(eventData.content)) {
                            rawDataItems = eventData.content
                          } else {
                            rawDataItems = [eventData.content]
                          }

                          // Convert to expected format
                          const processedData = rawDataItems.map((item: any, index: number) => ({
                            answer: item.answer || 'Analysis result',
                            UIDs: Array.isArray(item.UIDs) ? item.UIDs.map((uid: any) => String(uid)) : [],
                            datasets: Array.isArray(item.datasets) ? item.datasets : [],
                            chunk_index: item.chunk_index ?? index,
                            record_count: item.record_count || item.UIDs?.length || 0
                          }))
                            .filter((item: any) => item.UIDs.length > 0)

                          callbacks.onRawDataComplete?.({
                            data: processedData,
                            total_records: processedData.reduce((sum, item) => sum + (item.record_count || 0), 0),
                            total_chunks: processedData.length
                          })
                        } catch (e) {
                          console.error('❌ Failed to parse raw_data_complete:', e)
                          // Still signal completion even on parse error
                          callbacks.onRawDataComplete?.({ data: [], total_records: 0, total_chunks: 0 })
                        }
                      } else {
                        // Empty content — still signal raw data is done
                        callbacks.onRawDataComplete?.({ data: [], total_records: 0, total_chunks: 0 })
                      }
                      break

                    case 'chart_data':
                      if (isCancelled()) break
                      if (eventData.content) {
                        try {
                          const charts = typeof eventData.content === 'string'
                            ? JSON.parse(eventData.content)
                            : eventData.content
                          if (Array.isArray(charts)) {
                            callbacks.onChartData?.(charts)
                          }
                        } catch (e) {
                          console.error('Failed to parse chart_data:', e)
                        }
                      }
                      break

                    case 'complete':
                      if (isCancelled()) return
                      let completionUsage = undefined
                      let completionMainText: string = 'Analysis completed successfully'
                      try {
                        const parsed = typeof eventData.content === 'string'
                          ? JSON.parse(eventData.content) : eventData.content
                        if (parsed?.usage) completionUsage = parsed.usage
                        completionMainText = parsed?.main_text || parsed?.content || completionMainText
                      } catch {
                        // Plain string — use as-is
                        if (eventData.content) completionMainText = eventData.content
                      }
                      callbacks.onAnswerComplete?.({
                        main_text: completionMainText,
                        _complete: true,
                        usage: completionUsage,
                      })
                      return // End streaming

                    case 'stream_end':
                      if (isCancelled()) return
                      callbacks.onAnswerComplete?.({
                        main_text: eventData.content || 'Stream completed',
                        _stream_end: true
                      })
                      return // End streaming

                    case 'answer_complete':
                      if (eventData.data) {
                        callbacks.onAnswerComplete?.(eventData.data)
                      } else {
                        callbacks.onAnswerComplete?.({
                          main_text: eventData.content || 'Analysis completed',
                          _legacy_complete: true
                        })
                      }
                      return // End streaming

                    case 'cancelled':
                      // Response was interrupted by user
                      callbacks.onCancelled?.()
                      currentQueryIdRef.current = null
                      return // End streaming

                    case 'error':
                      callbacks.onError?.(new Error(eventData.content || eventData.message || 'Unknown error'))
                      return // End streaming

                    default:
                    //console.log('❓ Unknown SSE event type:', eventData.type)
                  }
                } catch (error) {
                  console.error('Failed to parse Streamlit-style SSE event:', error)
                  // Continue processing other events instead of breaking
                }
              }
            }

            // Process any remaining data in buffer
            if (buffer.trim() && buffer.startsWith('data: ')) {
              const jsonStr = buffer.slice(6)
              if (jsonStr.trim()) {
                try {
                  const eventData = parseStreamlitSSEEvent(jsonStr)

                  if (eventData.type === 'answer_complete' && eventData.data) {
                    callbacks.onAnswerComplete?.(eventData.data)
                  }
                } catch (error) {
                  console.error('Failed to parse final SSE event:', error)
                }
              }
            }
          } catch (error) {
            console.error('Error processing Streamlit-style stream:', error)
            callbacks.onError?.(error instanceof Error ? error : new Error('Unknown streaming error'))
          } finally {
            reader.releaseLock()
          }
        }

        processStream()
      } catch (error) {
        console.error('Error starting Streamlit-style stream:', error)
        callbacks.onError?.(error instanceof Error ? error.message : 'Unknown error')
      }
    }

    startStream()
    return cleanup
  }

  // Reconnect to an existing stream (e.g., after page navigation)
  const reconnectToStream = (queryId: string, callbacks: StreamlitStyleStreamingCallbacks) => {
    // Reset cancelled flag
    isCancelledRef.current = false
    currentQueryIdRef.current = queryId

    const startReconnection = async () => {
      try {
        if (isCancelledRef.current) return

        const response = await amaApiService.streamCeleryResults(queryId)

        if (isCancelledRef.current) return

        if (!response.body) {
          callbacks.onError?.('No response body available')
          return
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()

        const cleanup = () => {
          reader.cancel()
          reader.releaseLock()
        }
        cleanupRef.current = cleanup

        // Same stream processing logic as startStreaming
        let buffer = ''
        try {
          while (true) {
            if (isCancelledRef.current) return
            const { done, value } = await reader.read()
            if (done) break
            if (isCancelledRef.current) return

            const chunk = decoder.decode(value, { stream: true })
            buffer += chunk
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              if (isCancelledRef.current) return
              if (line.trim() === '') continue
              if (!line.startsWith('data: ')) continue

              const jsonStr = line.slice(6)
              if (jsonStr.trim() === '') continue

              try {
                const eventData = parseStreamlitSSEEvent(jsonStr)
                const isCancelled = () => isCancelledRef.current

                switch (eventData.type) {
                  case 'thinking_start':
                    if (!isCancelled()) callbacks.onThinkingStart?.(eventData.content || eventData.message || 'Starting analysis...')
                    break
                  case 'segment_progress':
                    if (!isCancelled()) callbacks.onSegmentProgress?.(
                      eventData.progress || 0,
                      eventData.total || 0,
                      eventData.content || eventData.message || `Processing segment ${eventData.progress}/${eventData.total}`
                    )
                    break
                  case 'status':
                    if (!isCancelled()) callbacks.onThinkingUpdate?.(eventData.content || eventData.message || 'Processing...')
                    break
                  case 'thinking_update':
                    if (!isCancelled()) callbacks.onThinkingUpdate?.(eventData.content || eventData.message || 'Processing...')
                    break
                  case 'thinking_complete':
                    if (!isCancelled()) callbacks.onThinkingComplete?.()
                    break
                  case 'analysis_complete':
                    if (!isCancelled()) callbacks.onAnalysisComplete?.(eventData.content || eventData.message || 'Analysis complete')
                    break
                  case 'answer_start':
                    if (!isCancelled()) callbacks.onAnswerStart?.()
                    break
                  case 'answer_chunk':
                    if (!isCancelled()) callbacks.onAnswerChunk?.(eventData.content || '')
                    break
                  case 'raw_data_chunk':
                    break
                  case 'raw_data_complete':
                    if (isCancelled()) break
                    if (eventData.content) {
                      try {
                        let rawDataItems = []
                        if (typeof eventData.content === 'string') {
                          rawDataItems = JSON.parse(eventData.content)
                        } else if (Array.isArray(eventData.content)) {
                          rawDataItems = eventData.content
                        } else {
                          rawDataItems = [eventData.content]
                        }
                        const processedData = rawDataItems.map((item: any, index: number) => ({
                          answer: item.answer || 'Analysis result',
                          UIDs: Array.isArray(item.UIDs) ? item.UIDs.map((uid: any) => String(uid)) : [],
                          datasets: Array.isArray(item.datasets) ? item.datasets : [],
                          chunk_index: item.chunk_index ?? index,
                          record_count: item.record_count || item.UIDs?.length || 0
                        })).filter((item: any) => item.UIDs.length > 0)
                        callbacks.onRawDataComplete?.({
                          data: processedData,
                          total_records: processedData.reduce((sum: number, item: any) => sum + (item.record_count || 0), 0),
                          total_chunks: processedData.length
                        })
                      } catch (e) {
                        callbacks.onRawDataComplete?.({ data: [], total_records: 0, total_chunks: 0 })
                      }
                    } else {
                      callbacks.onRawDataComplete?.({ data: [], total_records: 0, total_chunks: 0 })
                    }
                    break
                  case 'chart_data':
                    if (isCancelled()) break
                    if (eventData.content) {
                      try {
                        const charts = typeof eventData.content === 'string'
                          ? JSON.parse(eventData.content) : eventData.content
                        if (Array.isArray(charts)) callbacks.onChartData?.(charts)
                      } catch (e) {}
                    }
                    break
                  case 'complete':
                    if (isCancelled()) return
                    callbacks.onAnswerComplete?.({ main_text: eventData.content || 'Analysis completed successfully', _complete: true })
                    return
                  case 'stream_end':
                    if (isCancelled()) return
                    callbacks.onAnswerComplete?.({ main_text: eventData.content || 'Stream completed', _stream_end: true })
                    return
                  case 'answer_complete':
                    if (eventData.data) {
                      callbacks.onAnswerComplete?.(eventData.data)
                    } else {
                      callbacks.onAnswerComplete?.({ main_text: eventData.content || 'Analysis completed', _legacy_complete: true })
                    }
                    return
                  case 'cancelled':
                    callbacks.onCancelled?.()
                    currentQueryIdRef.current = null
                    return
                  case 'error':
                    callbacks.onError?.(new Error(eventData.content || eventData.message || 'Unknown error'))
                    return
                }
              } catch (error) {
                // Continue processing other events
              }
            }
          }
        } catch (error) {
          callbacks.onError?.(error instanceof Error ? error : new Error('Unknown streaming error'))
        } finally {
          reader.releaseLock()
        }
      } catch (error) {
        console.error('Error reconnecting to stream:', error)
        callbacks.onError?.(error instanceof Error ? error.message : 'Unknown error')
      }
    }

    startReconnection()
  }

  // Disconnect the SSE reader without cancelling the backend query
  // Used when switching chats — backend keeps processing
  const disconnectStream = () => {
    isCancelledRef.current = true
    try {
      cleanupRef.current()
      cleanupRef.current = () => {}
    } catch {}
    currentQueryIdRef.current = null
  }

  // Cancel the current query
  const cancelCurrentQuery = () => {
    console.log('🛑 Cancelling current query...')

    // 1. Set cancelled flag FIRST to stop all callbacks
    isCancelledRef.current = true

    // 2. Close the stream reader to stop receiving data
    try {
      cleanupRef.current()
      cleanupRef.current = () => {}
    } catch (e) {
      // Ignore cleanup errors
    }

    // 3. Call the cancel API to stop backend processing (fire and forget)
    const queryId = currentQueryIdRef.current
    if (queryId) {
      amaApiService.cancelQuery(queryId)
        .then(() => console.log('✅ Backend query cancelled'))
        .catch(error => console.error('Failed to cancel query:', error))
      currentQueryIdRef.current = null
    }
  }

  return { startStreaming, reconnectToStream, disconnectStream, cancelCurrentQuery, getCurrentQueryId: () => currentQueryIdRef.current }
}

// Streaming Thinking Hook
export interface StreamingThinkingEvent {
  type: 'thinking_title' | 'complete' | 'error'
  content: string
  processingTime?: number
  thoughts?: number
  answers?: number
}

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
    let eventSource: EventSource | null = null

    const cleanup = () => {
      if (eventSource) {
        eventSource.close()
        eventSource = null
      }
    }

    // Create a URL with the request data as query parameters for SSE
    // Since SSE only supports GET requests, we need to use a different approach
    // We'll use fetch with streaming instead
    const startStream = async () => {
      try {
        const response = await fetch('/api/ama/thinking/stream', {
          method: 'POST', // Backend expects POST but will proxy to SSE
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'text/event-stream',
            'Cache-Control': 'no-cache',
          },
          body: JSON.stringify(request),
        })

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const reader = response.body?.getReader()
        if (!reader) {
          throw new Error('Response body is not readable')
        }

        const processStream = async () => {
          try {
            while (true) {
              const { done, value } = await reader.read()
              if (done) break

              const text = new TextDecoder().decode(value)
              const lines = text.split('\n')

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  try {
                    const eventData = JSON.parse(line.substring(6)) as StreamingThinkingEvent

                    switch (eventData.type) {
                      case 'thinking_title':
                        callbacks.onThinkingTitle?.(eventData.content)
                        break
                      case 'complete':
                        callbacks.onComplete?.({
                          processingTime: eventData.processingTime,
                          thoughts: eventData.thoughts,
                          answers: eventData.answers,
                        })
                        return // End streaming
                      case 'error':
                        callbacks.onError?.(eventData.content)
                        return // End streaming
                    }
                  } catch (parseError) {
                    console.error('Failed to parse SSE event:', parseError)
                  }
                }
              }
            }
          } catch (error) {
            callbacks.onError?.(error instanceof Error ? error.message : 'Unknown streaming error')
          } finally {
            reader.releaseLock()
          }
        }

        processStream()
      } catch (error) {
        callbacks.onError?.(error instanceof Error ? error.message : 'Unknown error')
      }
    }

    startStream()

    return cleanup
  }

  return { startStreaming }
}
