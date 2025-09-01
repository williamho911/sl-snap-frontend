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

export const useAmaModelsQuery = () => {
  return useQuery<ModelsResponse>({
    queryKey: [AMA_MODELS_QUERY_KEY],
    queryFn: () => amaApiService.getAvailableModels(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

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