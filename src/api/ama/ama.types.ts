export enum AmaModelProvider {
  GEMINI25PRO = 'gemini-2.5-pro',
  GEMINI25FLASH = 'gemini-2.5-flash',
  GEMINI25FLASHLITE = 'gemini-2.5-flash-lite',
  GEMINI3PROPREVIEW = 'gemini-3-pro-preview',
  GPT5 = 'gpt-5',
  GPT5MINI = 'gpt-5-mini',
  GPT5NANO = 'gpt-5-nano'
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

export interface RelatedDataItem {
  answer: string
  UIDs: (string | number)[]
}

export interface AdvancedMessageContent {
  type: string  // "text", "final_answer_with_related_data", "raw_data", "multi_part_message"
  data: string | RelatedDataItem[] | Record<string, any>
  main_text?: string  // For final_answer_with_related_data type
  parts?: Record<string, any>[]  // For multi_part_message type
  segmentAnalysis?: string[]  // For triple-nested JSON segment analysis data
}

export interface EnhancedChatResponse {
  success: boolean
  data: string | AdvancedMessageContent
  thinking?: string
  processingTime: number
  model: string
  dataRows: number
  chunks: number
  sources?: AmaSource[]
  messageType?: string  // "text", "final_answer_with_related_data", "raw_data"
  header?: string
  footer?: string
  raw_json_data?: RelatedDataItem[]  // Store raw JSON for frontend processing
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
  answerStyle?: string
  maxWorkersKey?: string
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
  dataset?: string
  datasets?: string[]
  timeRange?: string
  dateRange?: {
    from?: string;
    to?: string;
  }
  sentiments?: string[]
  categories?: string[]
  products?: string[]
  brands?: string[]
}
