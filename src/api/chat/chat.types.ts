/**
 * Chat API Types
 * Types for managing AMA conversation history
 */

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  thinking?: string | null
  metadata?: {
    model?: string
    processing_time?: number
    chunks_processed?: number
    total_rows?: number
    answer_styles?: string[]
    // Related data for displaying UIDs table
    related_data?: Array<{ answer: string; UIDs: (string | number)[] }>
    message_type?: string
  } | null
  sequence: number
  created_at: string
}

export interface Chat {
  id: string
  title: string
  model?: string | null
  created_at: string
  updated_at: string
  is_archived: boolean
}

export interface ChatWithMessages extends Chat {
  filters?: Record<string, unknown> | null
  messages: ChatMessage[]
  active_query_id?: string | null  // Currently processing query ID
  total_messages: number
  message_limit: number
  message_offset: number
}

export interface ChatsListResponse {
  chats: Chat[]
  total: number
  limit: number
  offset: number
}

export interface ChatActionResponse {
  success: boolean
  message: string
}

export interface UpdateChatTitleRequest {
  title: string
}

export interface ListChatsParams {
  limit?: number
  offset?: number
  include_archived?: boolean
}

export interface GetChatMessagesParams {
  message_limit?: number
  message_offset?: number
}
