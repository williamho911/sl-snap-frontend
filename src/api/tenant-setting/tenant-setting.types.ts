export interface LLMModel {
  id: string
  name: string
  description: string
  provider: string
  model: string
  enabled: boolean
  icon?: string
  capabilities?: string[]
  pricing?: {
    inputCost: number
    outputCost: number
    currency: string
  }
}

export interface LLMModelsResponse {
  models: LLMModel[]
  count: number
}

export interface UpdateLLMModelRequest {
  enabled: boolean
}