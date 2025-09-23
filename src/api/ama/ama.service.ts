import { ApiService } from '../apiService'
import { withAuthHooks } from '@/api/auth'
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
    console.log('🔍 Frontend: Sending chart request with filters:', filters)
    
    const requestBody = {
      filters: {
        timeRange: filters.timeRange || 'all-time',
        sentiments: filters.sentiments || [],
        categories: filters.categories || [],
        products: filters.products || [],
        brands: filters.brands || []
      }
    }
    
    console.log('📤 Frontend: Request body:', requestBody)
    
    // Use the backend API for dataset charts
    const response = await this.post<DatasetChartsResponse, { filters?: any }>('ama/dataset-charts', requestBody)
    
    console.log('📥 Frontend: Response received:', response)
    
    return response
  }

  async lookupUIDs(uids: string[], dataset: string): Promise<any> {
    console.log('🔍 Frontend: Looking up UIDs:', uids, 'in dataset:', dataset)
    
    const requestBody = {
      uids: uids,
      dataset: dataset
    }
    
    const response = await this.post<any, { uids: string[]; dataset: string }>('ama/lookup-uids', requestBody)
    
    console.log('📥 Frontend: UID lookup response:', response)
    
    return response
  }

  async getDatasetFilters(datasetName: string): Promise<{ sentiments: string[]; categories: string[]; products: string[]; brands: string[] }> {
    console.log('🔍 Frontend: Getting filter options for dataset:', datasetName)
    
    const response = await this.get<{ sentiments: string[]; categories: string[]; products: string[]; brands: string[] }>(`ama/datasets/${encodeURIComponent(datasetName)}/filters`)
    
    console.log('📥 Frontend: Dataset filters response:', response)
    
    return response
  }

  // NEW STREAMLIT-STYLE SERVICE METHODS
  async chatStreamlitStyle(request: ChatRequest): Promise<any> {
    console.log('🆕 Frontend: Sending Streamlit-style chat request:', request)
    
    const response = await this.post<any, ChatRequest>('ama/chat-streamlit-style', request)
    
    console.log('📥 Frontend: Streamlit-style chat response:', response)
    
    return response
  }

  async chatStreamlitStyleStream(request: ChatRequest): Promise<Response> {
    console.log('🆕 Frontend: Starting Streamlit-style streaming request:', request)
    
    // Use fetch directly for streaming responses
    //https://socialink-alpha.cmrs.oozou.network/api/chat-streamlit-style/stream/enhanced
    const response = await fetch(`https://socialink-alpha.cmrs.oozou.network/api/chat-streamlit-style/stream/enhanced/async`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    return response
  }

  private getAuthHeaders(): Record<string, string> {
    // Get auth headers from the existing service configuration
    // This will include any authentication tokens
    const headers: Record<string, string> = {}
    
    // Add any auth headers that are configured in the base service
    // You may need to adjust this based on your auth implementation
    return headers
  }
}

export const amaApiService = new AmaApiService()