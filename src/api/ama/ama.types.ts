export enum AmaModelProvider {
  GEMINI = 'gemini-2.5-pro',
  OPENAI = 'o3-mini',
  GROQ_LLAMA = 'meta-llama/llama-4-scout-17b-16e-instruct',
  GROQ_DEEPSEEK = 'deepseek-r1-distill-qwen-32b'
}

export enum AmaResponseFormat {
  JSON = 'JSON',
  TEXT = 'Text'
}

export interface AmaMessage {
  role: 'user' | 'assistant'
  content: string
  metadata?: Record<string, any>
  thinking?: string
}

export interface AmaSource {
  uid: string
  text: string
  metadata?: Record<string, any>
  documentId?: string
  classificationSchemaId?: string
}

export interface AmaResponse {
  success: boolean
  message?: string
  data?: any
  error?: string
  model?: string
  responseFormat?: string
  processingTime?: number
  sources?: AmaSource[]
  thinking?: string
}

export interface AskQuestionRequest {
  question: string
  model?: AmaModelProvider
  responseFormat?: AmaResponseFormat
  classificationSchemaIds?: string[]
  documentIds?: string[]
  context?: Record<string, any>
}

export interface ChatRequest {
  question: string
  history?: AmaMessage[]
  model?: AmaModelProvider
  responseFormat?: AmaResponseFormat
  classificationSchemaIds?: string[]
  documentIds?: string[]
  context?: Record<string, any>
}

export interface ModelsResponse {
  models: string[]
}

export interface ResponseFormatsResponse {
  formats: string[]
}

export interface DatasetsResponse {
  datasets: string[]
}

export interface ChartData {
  labels: string[]
  data: number[]
  colors: string[]
  total: number
}

export interface DatasetChartsResponse {
  success: boolean
  sentiment_distribution: ChartData
  top_categories: ChartData
  top_products: ChartData
  total_rows: number
  error?: string
}

export interface ChartFilters {
  dataset: string
  timeRange?: string
  sentiments?: string[]
  categories?: string[]
  products?: string[]
}