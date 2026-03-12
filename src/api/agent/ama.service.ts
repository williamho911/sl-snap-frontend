import { ApiService } from '../apiService'
import { withAuthHooks } from '@/api/auth'
import { classifierApiURL } from '@/utils/env'
import { useStore } from '@/store'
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

class AmaApiService extends ApiService {
  constructor() {
    super({ timeout: 1000000 })
    this.extend({
      hooks: {
        ...withAuthHooks,
      },
    })
  }
  async askQuestion(request: AskQuestionRequest): Promise<AmaResponse> {
    return this.post<AmaResponse, AskQuestionRequest>('ama/ask', request)
  }

  // async chat(request: ChatRequest): Promise<AmaResponse> {
  //   return this.post<AmaResponse, ChatRequest>('ama/chatting', request)
  // }

  async getAvailableModels(): Promise<ModelsResponse> {
    const response = await fetch('http://localhost:8502/api/models', {
      headers: {
        'Authorization': 'Bearer cmrs2024',
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    return { data: data.models || [] }
  }

  async getResponseFormats(): Promise<ResponseFormatsResponse> {
    // Return static response formats since they're not dynamic
    return {
      data: [
        { value: 'JSON', label: 'JSON (Structured)' },
        { value: 'TEXT', label: 'Text (Natural)' }
      ]
    }
  }

  async getAvailableDatasets(): Promise<DatasetsResponse> {
    const response = await fetch('http://localhost:8502/api/datasets', {
      headers: {
        'Authorization': 'Bearer cmrs2024',
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    return { datasets: data.datasets || [] }
  }


  async chat(request: ChatRequest): Promise<AmaResponse> {
    return this.post<AmaResponse, ChatRequest>('ama/chat-streamlit-compatible', request)  // Back to original endpoint
  }

  async chatEnhanced(request: ChatRequest): Promise<EnhancedChatResponse> {
    return this.post<EnhancedChatResponse, ChatRequest>('ama/chat-enhanced', request)  // New enhanced endpoint via cmrs-backend proxy
  }

  async getThinking(request: ChatRequest): Promise<{ success: boolean; thinking?: string; error?: string; processingTime?: number; model?: string }> {
    return this.post<{ success: boolean; thinking?: string; error?: string; processingTime?: number; model?: string }, ChatRequest>('ama/thinking', request)
  }

  async generateSummary(request: {
    answersData: string;
    originalQuery: string;
    model: string;
  }): Promise<{ success: boolean; header?: string; footer?: string; error?: string; processingTime?: number; model?: string }> {
    // Use the backend API for enhanced summary generation
    return this.post<{ success: boolean; header?: string; footer?: string; error?: string; processingTime?: number; model?: string }, any>('ama/generate-summary', request)
  }

  async generateStructuredText(request: {
    header: string;
    footer: string;
    answersData: string;
    model: string;
  }): Promise<{ success: boolean; text?: string; error?: string; processingTime?: number; model?: string }> {
    // Use the backend API for enhanced structured text generation
    return this.post<{ success: boolean; text?: string; error?: string; processingTime?: number; model?: string }, any>('ama/generate-structured-text', request)
  }

  async getDatasetCharts(filters: ChartFilters): Promise<DatasetChartsResponse> {
    const requestBody = {
      dataset: filters.dataset || '2025-05-07 Data',
      filters: {
        timeRange: filters.timeRange || 'all-time',
        startDate: filters.dateRange?.from,
        endDate: filters.dateRange?.to,
        sentiments: filters.sentiments || [],
        categories: filters.categories || [],
        products: filters.products || [],
        brands: filters.brands || [],
        datasets: filters.datasets || []
      }
    }

    // Use the backend API for dataset charts
    const response = await this.post<DatasetChartsResponse, { filters?: any }>('ama/dataset-charts', requestBody)

    return response
  }

  async lookupUIDs(uids: string[], dataset: string): Promise<any> {
    const requestBody = {
      uids: uids,
      dataset: dataset
    }

    return this.post<any, { uids: string[]; dataset: string }>('ama/lookup-uids', requestBody)
  }

  async getDatasetFilters(selectedDatasets?: string[]): Promise<{ sentiments: string[]; categories: string[]; products: string[]; brands: string[]; datasets: string[] }> {
    // Build query string with selected datasets for scoped filter options
    let url = 'ama/dataset-filters'
    if (selectedDatasets && selectedDatasets.length > 0) {
      const params = new URLSearchParams()
      selectedDatasets.forEach(ds => params.append('datasets', ds))
      url += `?${params.toString()}`
    }
    const response = await this.get<{ sentiments: string[]; categories: string[]; products: string[]; brands: string[]; datasets: string[] }>(url)
    return response
  }

  // NEW STREAMLIT-STYLE SERVICE METHODS
  async chatStreamlitStyle(request: ChatRequest): Promise<any> {
    const response = await this.post<any, ChatRequest>('ama/chat-streamlit-style', request)
    return response
  }

  // NEW CELERY-BASED TWO-API APPROACH
  async askUsingCelery(request: ChatRequest): Promise<{ query_id: string; status: string; chat_id?: string }> {
    // Submit question to get query_id
    const response = await fetch(classifierApiURL('/classifier/v1/ama/ask').toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer cmrs2024',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const result = await response.json()
    return result
  }

  async streamCeleryResults(query_id: string): Promise<Response> {
    // Stream results using query_id
    const response = await fetch(classifierApiURL(`/classifier/v1/ama/stream/${query_id}`).toString(), {
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream',
        'Authorization': 'Bearer cmrs2024',
        ...this.getAuthHeaders(),
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    return response
  }

  async cancelQuery(query_id: string): Promise<{ success: boolean; message: string }> {
    // Cancel an ongoing query
    const response = await fetch(classifierApiURL(`/classifier/v1/ama/cancel/${query_id}`).toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer cmrs2024',
        ...this.getAuthHeaders(),
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    return response.json()
  }

  async getQueryStatus(queryId: string): Promise<{ status: string | null; query_id: string }> {
    const response = await fetch(classifierApiURL(`/classifier/v1/ama/status/${queryId}`).toString(), {
      method: 'GET',
      headers: {
        'Authorization': 'Bearer cmrs2024',
        ...this.getAuthHeaders(),
      },
    })
    if (!response.ok) {
      return { status: null, query_id: queryId }
    }
    return response.json()
  }

  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {}
    const { tenant } = useStore.getState()
    if (tenant?.slug) {
      headers['X-Tenant-Slug'] = tenant.slug
    }
    return headers
  }
}

export const amaApiService = new AmaApiService()
