import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { ChatInterface } from './components/chat-interface'
import { ChatSidebar } from './components/chat-sidebar'
import { useQueryClient } from '@tanstack/react-query'
import { CHATS_QUERY_KEY } from '@/api/chat'
import { useDatasetFiltersQuery } from '@/api/agent/ama.hooks'
import { usePersistedSelectedDatasets } from '@/hooks/use-persisted-state'

interface AMAProps {
  initialChatId?: string | null
}

export default function AMA({ initialChatId = null }: AMAProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Chat state
  const [activeChatId, setActiveChatId] = useState<string | null>(initialChatId)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)

  // Dataset filter state - persisted via Zustand
  const [selectedDatasets, setSelectedDatasets] = usePersistedSelectedDatasets()

  // Fetch dataset options for the sidebar filter
  // Uses new API signature: pass undefined to get all options (no dataset scoping)
  const { data: datasetFilters, isLoading: datasetsLoading } = useDatasetFiltersQuery(undefined, {
    staleTime: 5 * 60 * 1000, // 5 minutes - refetch if data is stale
    gcTime: 60 * 60 * 1000, // 1 hour - keep filter options cached longer
    refetchOnWindowFocus: false, // Don't refetch when returning to tab
    refetchOnMount: 'always', // Always refetch on component mount
  })

  // Transform datasets to options format for MultiSelect
  const datasetOptions = useMemo(() => {
    if (datasetFilters?.datasets) {
      return datasetFilters.datasets.map(dataset => ({
        label: dataset,
        value: dataset
      }))
    }
    return []
  }, [datasetFilters?.datasets])

  // Validate persisted datasets against available options
  useEffect(() => {
    if (datasetFilters?.datasets) {
      setSelectedDatasets(prev => {
        if (prev.length === 0) return prev
        const validDatasets = prev.filter(
          dataset => datasetFilters.datasets.includes(dataset)
        )
        return validDatasets.length !== prev.length ? validDatasets : prev
      })
    }
  }, [datasetFilters?.datasets, setSelectedDatasets])

  // Handler for dataset selection changes
  const handleDatasetsChange = useCallback((datasets: string[]) => {
    setSelectedDatasets(datasets)
  }, [setSelectedDatasets])

  // Always refetch filters and charts when navigating to AMA route
  // This ensures fresh data is loaded every time the user lands on this page
  useEffect(() => {
    // Invalidate filters and charts queries to trigger fresh refetch
    queryClient.invalidateQueries({ queryKey: ['dataset-filters'] })
    queryClient.invalidateQueries({ queryKey: ['dataset-charts'] })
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
    navigate({ to: '/agent' })
  }, [navigate])

  // Clear active chat when all chats are deleted (fired from NavUser)
  useEffect(() => {
    const onAllChatsDeleted = () => handleNewChat()
    window.addEventListener('chats-deleted-all', onAllChatsDeleted)
    return () => window.removeEventListener('chats-deleted-all', onAllChatsDeleted)
  }, [handleNewChat])

  // Handle selecting a chat from sidebar
  const handleSelectChat = useCallback((chatId: string) => {
    setActiveChatId(chatId)
    navigate({ to: '/agent/$chatId', params: { chatId } })
  }, [navigate])

  // Handle when a new chat is created (after first message)
  const handleChatCreated = useCallback((newChatId: string) => {
    setActiveChatId(newChatId)
    navigate({ to: '/agent/$chatId', params: { chatId: newChatId } })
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
          selectedDatasets={selectedDatasets}
          datasetOptions={datasetOptions}
          onDatasetsChange={handleDatasetsChange}
          datasetsLoading={datasetsLoading}
        />

        {/* Chat Interface */}
        <div className="flex-1 min-h-0 flex flex-col">
          <ChatInterface
            chatId={activeChatId}
            onChatCreated={handleChatCreated}
            selectedDatasets={selectedDatasets}
          />
        </div>
      </Main>
    </>
  )
}
