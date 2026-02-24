/**
 * Chat API Hooks
 * React Query hooks for chat history management
 */

import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query'
import { chatApiService } from './chat.service'
import { useStore } from '@/store'
import {
  Chat,
  ChatWithMessages,
  ChatsListResponse,
  ListChatsParams,
  GetChatMessagesParams
} from './chat.types'

// Query keys
export const CHATS_QUERY_KEY = 'chats'
export const CHAT_DETAIL_QUERY_KEY = 'chat-detail'

/**
 * Hook to list user's chats with infinite scroll support
 */
export function useChatsQuery(params: ListChatsParams = {}) {
  const user = useStore((state) => state.user)
  const userId = user?.id

  return useInfiniteQuery<ChatsListResponse>({
    queryKey: [CHATS_QUERY_KEY, userId, params],
    queryFn: async ({ pageParam = 0 }) => {
      if (!userId) throw new Error('User not authenticated')
      return chatApiService.listChats(userId, {
        ...params,
        offset: pageParam as number,
      })
    },
    getNextPageParam: (lastPage) => {
      const nextOffset = lastPage.offset + lastPage.limit
      return nextOffset < lastPage.total ? nextOffset : undefined
    },
    initialPageParam: 0,
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

/**
 * Hook to get a simple list of chats (non-infinite, for sidebar)
 */
export function useChatsListQuery(params: ListChatsParams = {}) {
  const user = useStore((state) => state.user)
  const userId = user?.id

  return useQuery<ChatsListResponse>({
    queryKey: [CHATS_QUERY_KEY, 'list', userId, params],
    queryFn: async () => {
      if (!userId) throw new Error('User not authenticated')
      return chatApiService.listChats(userId, params)
    },
    enabled: !!userId,
    staleTime: 1 * 60 * 1000, // 1 minute
  })
}

/**
 * Hook to get a specific chat with messages
 */
export function useChatDetailQuery(
  chatId: string | null,
  params: GetChatMessagesParams = {}
) {
  const user = useStore((state) => state.user)
  const userId = user?.id

  return useQuery<ChatWithMessages>({
    queryKey: [CHAT_DETAIL_QUERY_KEY, chatId, userId, params],
    queryFn: async () => {
      if (!userId) throw new Error('User not authenticated')
      if (!chatId) throw new Error('Chat ID required')
      return chatApiService.getChat(userId, chatId, params)
    },
    enabled: !!userId && !!chatId,
    staleTime: 30 * 1000, // 30 seconds
  })
}

/**
 * Hook to update chat title
 */
export function useUpdateChatTitleMutation() {
  const queryClient = useQueryClient()
  const user = useStore((state) => state.user)
  const userId = user?.id

  return useMutation({
    mutationFn: async ({ chatId, title }: { chatId: string; title: string }) => {
      if (!userId) throw new Error('User not authenticated')
      return chatApiService.updateChatTitle(userId, chatId, title)
    },
    onSuccess: (_, { chatId, title }) => {
      // Update the title in cache without refetching (preserves list order)
      queryClient.setQueriesData<ChatsListResponse>(
        { queryKey: [CHATS_QUERY_KEY] },
        (old) => {
          if (!old) return old
          return {
            ...old,
            chats: old.chats.map((chat) =>
              chat.id === chatId ? { ...chat, title } : chat
            ),
          }
        }
      )
      queryClient.invalidateQueries({ queryKey: [CHAT_DETAIL_QUERY_KEY, chatId] })
    },
  })
}

/**
 * Hook to archive a chat
 */
export function useArchiveChatMutation() {
  const queryClient = useQueryClient()
  const user = useStore((state) => state.user)
  const userId = user?.id

  return useMutation({
    mutationFn: async (chatId: string) => {
      if (!userId) throw new Error('User not authenticated')
      return chatApiService.archiveChat(userId, chatId)
    },
    onSuccess: (_, chatId) => {
      // Invalidate the chats list
      queryClient.invalidateQueries({ queryKey: [CHATS_QUERY_KEY] })
      // Remove the specific chat from cache
      queryClient.removeQueries({ queryKey: [CHAT_DETAIL_QUERY_KEY, chatId] })
    },
  })
}

/**
 * Hook to archive all chats for the current user
 */
export function useArchiveAllChatsMutation() {
  const queryClient = useQueryClient()
  const user = useStore((state) => state.user)
  const userId = user?.id

  return useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('User not authenticated')
      return chatApiService.archiveAllChats(userId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [CHATS_QUERY_KEY] })
      queryClient.removeQueries({ queryKey: [CHAT_DETAIL_QUERY_KEY] })
    },
  })
}

/**
 * Hook to add a new chat to the cache optimistically
 * Called after the /ama/ask endpoint returns a new chat_id
 */
export function useAddChatToCache() {
  const queryClient = useQueryClient()

  return (chat: Chat) => {
    // Invalidate and refetch the chats list
    queryClient.invalidateQueries({ queryKey: [CHATS_QUERY_KEY] })
  }
}
