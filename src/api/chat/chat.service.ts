/**
 * Chat API Service
 * Handles API calls for chat history management
 */

import { classifierApiURL } from '@/utils/env'
import {
  Chat,
  ChatWithMessages,
  ChatsListResponse,
  ChatActionResponse,
  ListChatsParams,
  GetChatMessagesParams,
  UpdateChatTitleRequest
} from './chat.types'

class ChatApiService {
  private baseUrl = '/classifier/v1/chats'

  private async fetchWithAuth<T>(
    url: string,
    options: RequestInit = {},
    userId: string
  ): Promise<T> {
    const response = await fetch(classifierApiURL(url).toString(), {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer cmrs2024',
        'X-User-ID': userId,
        ...options.headers,
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP ${response.status}: ${errorText}`)
    }

    return response.json()
  }

  /**
   * List all chats for the current user
   */
  async listChats(
    userId: string,
    params: ListChatsParams = {}
  ): Promise<ChatsListResponse> {
    const { limit = 20, offset = 0, include_archived = false } = params
    const queryParams = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString(),
      include_archived: include_archived.toString(),
    })

    return this.fetchWithAuth<ChatsListResponse>(
      `${this.baseUrl}?${queryParams}`,
      { method: 'GET' },
      userId
    )
  }

  /**
   * Get a specific chat with its messages
   */
  async getChat(
    userId: string,
    chatId: string,
    params: GetChatMessagesParams = {}
  ): Promise<ChatWithMessages> {
    const { message_limit = 50, message_offset = 0 } = params
    const queryParams = new URLSearchParams({
      message_limit: message_limit.toString(),
      message_offset: message_offset.toString(),
    })

    return this.fetchWithAuth<ChatWithMessages>(
      `${this.baseUrl}/${chatId}?${queryParams}`,
      { method: 'GET' },
      userId
    )
  }

  /**
   * Update a chat's title
   */
  async updateChatTitle(
    userId: string,
    chatId: string,
    title: string
  ): Promise<ChatActionResponse> {
    const body: UpdateChatTitleRequest = { title }

    return this.fetchWithAuth<ChatActionResponse>(
      `${this.baseUrl}/${chatId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
      userId
    )
  }

  /**
   * Archive (soft delete) a chat
   */
  async archiveChat(
    userId: string,
    chatId: string
  ): Promise<ChatActionResponse> {
    return this.fetchWithAuth<ChatActionResponse>(
      `${this.baseUrl}/${chatId}`,
      { method: 'DELETE' },
      userId
    )
  }

  /**
   * Archive (soft delete) all chats for a user
   */
  async archiveAllChats(
    userId: string
  ): Promise<ChatActionResponse> {
    return this.fetchWithAuth<ChatActionResponse>(
      `${this.baseUrl}`,
      { method: 'DELETE' },
      userId
    )
  }
}

export const chatApiService = new ChatApiService()
