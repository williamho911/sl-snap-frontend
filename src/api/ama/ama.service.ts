import { ApiService } from '../apiService'
import { withAuthHooks } from '@/api/auth'
import {
  AskQuestionRequest,
  ChatRequest,
  AmaResponse,
  ModelsResponse,
  ResponseFormatsResponse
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
}

export const amaApiService = new AmaApiService()