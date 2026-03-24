export enum AmaModelProvider {
  CMRS_CLASSIFIER = 'cmrs-classifier',
  AUTO_ROUTING = 'Auto Routing',
  // GEMINI3PROPREVIEW = 'gemini-3-pro-preview',
  // GEMINI25PRO = 'gemini-2.5-pro',
  GEMINI3FLASH = 'gemini-3-flash-preview',
  GEMINI25FLASH = 'gemini-2.5-flash',
  GEMINI25FLASHLITE = 'gemini-2.5-flash-lite',
  GPT5 = 'gpt-5',
  GPT5MINI = 'gpt-5-mini',
  GPT5NANO = 'gpt-5-nano'
}

// Model aliases for display (matching cmrs-poc)
export const MODEL_ALIASES: Record<string, string> = {
  'cmrs-classifier': 'CMRS 2.5 Flash Classifier',
  'Auto Routing': 'Auto Routing',
  // 'gemini-3-pro-preview': 'Advanced Thinking (preview)',
  // 'gemini-2.5-pro': 'Thinking',
  'gemini-3-flash-preview': 'Thinking',
  'gemini-2.5-flash': 'Fast',
  'gemini-2.5-flash-lite': 'Basic',
  'gpt-5': 'GPT-5',
  'gpt-5-mini': 'GPT-5 Mini',
  'gpt-5-nano': 'GPT-5 Nano'
}

// Classification-side display names (used in dataset/classify UIs)
export const CLASSIFICATION_MODEL_DISPLAY_NAMES: Record<string, string> = {
  'cmrs-classifier': 'CMRS 2.5 Flash Classifier',
  'gemini/gemini-2.5-flash': 'Gemini 2.5 Flash',
  'gemini/gemini-2.5-flash-lite': 'Gemini 2.5 Flash Lite',
  'gemini/gemini-3-flash-preview': 'Gemini 3 Flash',
}

// Max worker options (matching cmrs-poc)
export const MAX_WORKER_OPTIONS: Record<string, string | number> = {
  'Dynamic': 'Dynamic',
  'Standard': 1,
  'Default 10x': 10,
  'MAX 20x': 20,
  'MAX 40x': 40,
  'MAX 80x': 80,
  'MAX 100x': 100,
  'MAX 200x': 200,
  'MAX 400x': 400
}

// Answer style options (matching cmrs-poc)
export const ANSWER_STYLE_OPTIONS = ['CMRS Guidelines', 'Standard']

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
  answerStyles?: string[]  // Multi-select support
  maxWorkersKey?: string
  enableDynamicThinking?: boolean  // Dynamic thinking budget control
  chatId?: string  // Existing chat ID for continuing conversations
  userId?: string  // User ID for creating new chats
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

export interface AnalyticsChartItem {
  title: string
  type: 'bar' | 'pie'
  data: ChartData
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
