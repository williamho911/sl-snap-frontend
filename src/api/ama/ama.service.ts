import { ApiService } from '../apiService'
import { withAuthHooks } from '@/api/auth'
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
}

export const amaApiService = new AmaApiService()