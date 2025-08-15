import { ApiService } from '../apiService'
import { withAuthHooks } from '@/api/auth'
import {
  AskQuestionRequest,
  ChatRequest,
  AmaResponse,
  ModelsResponse,
  ResponseFormatsResponse,
  DatasetsResponse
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

  async chat(request: ChatRequest): Promise<AmaResponse> {
    return this.post<AmaResponse, ChatRequest>('ama/chat', request)
  }

  async getAvailableModels(): Promise<ModelsResponse> {
    return this.get<ModelsResponse>('ama/models')
  }

  async getResponseFormats(): Promise<ResponseFormatsResponse> {
    return this.get<ResponseFormatsResponse>('ama/response-formats')
  }

  async getAvailableDatasets(): Promise<DatasetsResponse> {
    return this.get<DatasetsResponse>('ama/datasets')
  }

  async getThinking(request: ChatRequest): Promise<{ success: boolean; thinking?: string; error?: string; processingTime?: number; model?: string }> {
    // Use the POC API directly for thinking-only requests
    const response = await fetch('http://localhost:8502/api/thinking', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer cmrs2024',
      },
      body: JSON.stringify({
        question: request.question,
        history: request.history || [],
        model: request.model,
        context: {
          ...request.context,
          filters: {
            dataset: '[Legacy] 2025-05-07 Data', // Default dataset for now
            responseFormat: request.responseFormat,
            timeRange: 'all-time',
            sentiments: ['positive', 'neutral', 'negative']
          }
        },
        tenantId: 'test-tenant',
        userId: 'test-user',
      }),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    return response.json()
  }
}

export const amaApiService = new AmaApiService()