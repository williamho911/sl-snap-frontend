import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { amaApiService } from './ama.service'
import {
  AskQuestionRequest,
  ChatRequest,
  AmaResponse,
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
    queryFn: () => amaApiService.getDatasetCharts(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    ...options,
  })
}

export const useUIDLookupQuery = (uids: string[], dataset: string, options?: any) => {
  return useQuery({
    queryKey: ['uid-lookup', uids, dataset],
    queryFn: () => amaApiService.lookupUIDs(uids, dataset),
    enabled: uids.length > 0,
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: 1,
    ...options,
  })
}

export const useDatasetFiltersQuery = (datasetName: string, options?: any) => {
  return useQuery<{ sentiments: string[]; categories: string[]; products: string[]; brands: string[] }>({
    queryKey: ['dataset-filters', datasetName],
    queryFn: () => amaApiService.getDatasetFilters(datasetName),
    enabled: !!datasetName,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    ...options,
  })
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
            console.error('Error processing stream:', error)
            callbacks.onError?.(error instanceof Error ? error.message : 'Unknown streaming error')
          } finally {
            reader.releaseLock()
          }
        }

        processStream()
      } catch (error) {
        console.error('Error starting thinking stream:', error)
        callbacks.onError?.(error instanceof Error ? error.message : 'Unknown error')
      }
    }

    startStream()

    return cleanup
  }

  return { startStreaming }
}