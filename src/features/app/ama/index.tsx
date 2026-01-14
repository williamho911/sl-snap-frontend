import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { ChatInterface } from './components/chat-interface'
import { ChatSidebar } from './components/chat-sidebar'
import { useQueryClient } from '@tanstack/react-query'
import { CHATS_QUERY_KEY } from '@/api/chat'

interface AMAProps {
  initialChatId?: string | null
}

export default function AMA({ initialChatId = null }: AMAProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const hasRefetchedOnMount = useRef(false)

  // Chat state
  const [activeChatId, setActiveChatId] = useState<string | null>(initialChatId)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)

  // Refetch filters and charts when navigating to AMA route
  useEffect(() => {
    if (!hasRefetchedOnMount.current) {
      hasRefetchedOnMount.current = true
      // Invalidate filters and charts queries to trigger fresh refetch
      queryClient.invalidateQueries({ queryKey: ['dataset-filters'] })
      queryClient.invalidateQueries({ queryKey: ['dataset-charts'] })
    }
  }, [queryClient])

  // Sync with URL when initialChatId changes
  useEffect(() => {
    if (initialChatId !== undefined) {
      setActiveChatId(initialChatId)
    }
  }, [initialChatId])

  // Handle starting a new chat
  const handleNewChat = useCallback(() => {
    setActiveChatId(null)
    navigate({ to: '/ama' })
  }, [navigate])

  // Handle selecting a chat from sidebar
  const handleSelectChat = useCallback((chatId: string) => {
    setActiveChatId(chatId)
    navigate({ to: '/ama/$chatId', params: { chatId } })
  }, [navigate])

  // Handle when a new chat is created (after first message)
  const handleChatCreated = useCallback((newChatId: string) => {
    setActiveChatId(newChatId)
    navigate({ to: '/ama/$chatId', params: { chatId: newChatId } })
    // Invalidate chats list to show the new chat
    queryClient.invalidateQueries({ queryKey: [CHATS_QUERY_KEY] })
  }, [navigate, queryClient])

  return (
    <>
      {/*===== Top Heading =====*/}
      <Header>
        {/*<TopNav links={topNav} />*/}
        {/*<div className='ml-auto flex items-center space-x-4'>*/}
        {/*  <ThemeSwitch />*/}
        {/*  <ProfileDropdown />*/}
        {/*</div>*/}
      </Header>

      {/* ===== Main with Sidebar ===== */}
      <Main className="flex h-full p-0">
        {/* Chat History Sidebar */}
        <ChatSidebar
          activeChatId={activeChatId}
          onSelectChat={handleSelectChat}
          onNewChat={handleNewChat}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />

        {/* Chat Interface */}
        <div className="flex-1 min-h-0 flex flex-col">
          <ChatInterface
            chatId={activeChatId}
            onChatCreated={handleChatCreated}
          />
        </div>
      </Main>
    </>
  )
}
