import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, ChevronDown, Download, Loader2, Check, SlidersHorizontal, Plus, BarChart3, X, AlertCircle } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { ChatMessages, ChatForm } from '@/components/ui/chat'
import { MessageInput } from '@/components/ui/message-input'
import { type Message, ThinkingSection } from '@/components/ui/chat-message'
import SmartChatMessage from '@/components/ui/SmartChatMessage'
import { useChatMutation, useEnhancedChatMutation, useThinkingMutation, useDatasetChartsQuery, useDatasetFiltersQuery, useStreamlitStyleChatMutation, useStreamlitStyleStreaming } from '@/api/agent'
import { useChatDetailQuery, CHAT_DETAIL_QUERY_KEY } from '@/api/chat'
import { useTenantQuota, useTenantCreditQuota, useDecrementQuota, useDecrementCreditQuota } from '@/api/tenant'
import { useStore } from '@/store'
import { AmaMessage, AmaModelProvider, AmaResponseFormat, MODEL_ALIASES, type AnalyticsChartItem } from '@/api/agent/ama.types'
import { useStreamingChat } from '@/api/agent/ama.streaming'
import { amaApiService } from '@/api/agent/ama.service'
import { ChatSettings } from './chat-settings'
import { MultiSelect } from '@/components/multi-select'
import { CustomSelect } from '@/components/ui/custom-select'
import { DataTable } from './data-table'
import { DatasetCharts } from '@/components/charts/dataset-charts'
import { setGlobalStreamingState } from '@/components/ui/related-data-display'
import { MarkdownRenderer } from '@/components/ui/markdown-renderer'
import { AnalyticsInlineCharts } from '@/components/charts/analytics-inline-charts'
import DateRangePicker, { type DateRange } from '@/components/ui/date-range-picker'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

// Returns true when the user's selection covers every available option,
// meaning no real filtering is intended. Used to omit filters so the
// backend counts ALL rows including unclassified (NULL) ones.
const isAllSelected = (selected: string[] | undefined, available: string[] | undefined) =>
  !!available && available.length > 0 &&
  !!selected && selected.length >= available.length &&
  available.every(v => selected.includes(v))

const csvEscapeValue = (value: any): string => {
  if (value === null || value === undefined) return ''
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value)
  const escaped = str.replace(/"/g, '""').replace(/[\r\n]+/g, ' ')
  return `"${escaped}"`
}

const convertRowsToCSV = (rows: Record<string, any>[]): string => {
  if (!rows || rows.length === 0) return ''

  const headers = Array.from(new Set(rows.flatMap(row => Object.keys(row))))
  const headerLine = headers.map(header => csvEscapeValue(header)).join(',')
  const dataLines = rows.map(row => headers.map(header => csvEscapeValue(row[header])).join(','))

  return [headerLine, ...dataLines].join('\n')
}

const downloadCsvFile = (csvContent: string, filename: string) => {
  const blob = new Blob(['\uFEFF', csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export interface ChatInterfaceProps {
  initialMessages?: AmaMessage[]
  model?: AmaModelProvider
  responseFormat?: AmaResponseFormat
  classificationSchemaIds?: string[]
  documentIds?: string[]
  context?: Record<string, unknown>
  chatId?: string | null  // Existing chat ID for loading history
  onChatCreated?: (chatId: string) => void  // Callback when new chat is created
  selectedDatasets?: string[]  // Selected datasets from parent (sidebar)
}

export function ChatInterface({
  initialMessages = [],
  model = AmaModelProvider.GEMINI3FLASH,
  responseFormat = AmaResponseFormat.JSON,
  classificationSchemaIds = [],
  documentIds = [],
  context = {},
  chatId = null,
  onChatCreated,
  selectedDatasets: externalSelectedDatasets
}: ChatInterfaceProps) {
  // Convert AMA messages to Chat component format
  const convertToMessages = useCallback((amaMessages: AmaMessage[]): Message[] => {
    return amaMessages.map((msg, index) => ({
      id: `${index}`,
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      createdAt: new Date(),
    }))
  }, [])

  // Get current tenant, user and quota information
  const queryClient = useQueryClient()
  const { tenant, user } = useStore()
  const { data: quotaData, isLoading: isQuotaLoading, error: quotaError } = useTenantQuota(tenant?.id)
  const { data: creditQuotaData } = useTenantCreditQuota(tenant?.id)
  const decrementQuotaMutation = useDecrementQuota(tenant?.id)
  const decrementCreditQuotaMutation = useDecrementCreditQuota(tenant?.id)

  // Query existing chat history when chatId is provided
  const { data: chatDetailData, isLoading: isChatLoading } = useChatDetailQuery(chatId)

  const [messages, setMessages] = useState<Message[]>(convertToMessages(initialMessages))
  const [input, setInput] = useState('')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false)
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false)

  // Clear chat function
  const clearChat = useCallback(() => {
    setMessages([])
    setInput('')
    // Clear any streaming states
    setStreamingAnswerContent('')
    setIsStreamingAnswer(false)
    setStreamingThinkingContent('')
    setIsStreamingThinking(false)
    setIsSeparateApisProcessing(false)
    setStreamingMessageId(null)
    setPendingRelatedData([])
    setAnswerComplete(false)
    setRawDataComplete(false)
    setAnswerCompleteData(null)
    // Reset per-chat — user re-enables charts for each new conversation
    setChartsEnabled(false)
    setStreamingCharts([])
  }, [])

  // Track previous chatId to detect changes (not initial mount)
  const prevChatIdRef = useRef<string | null | undefined>(undefined)

  // Load chat history when chatId changes or chat data is fetched
  useEffect(() => {
    const isInitialMount = prevChatIdRef.current === undefined
    const chatIdChanged = prevChatIdRef.current !== chatId

    // Update ref for next render
    prevChatIdRef.current = chatId

    if (chatIdChanged && !isInitialMount) {
      // Chat ID changed - close the SSE reader (stop receiving events in UI)
      // but do NOT cancel the backend query — it keeps processing
      disconnectStream()
      // Reset UI streaming state so chat B doesn't show chat A's progress
      setStreamingAnswerContent('')
      setIsStreamingAnswer(false)
      setStreamingThinkingContent('')
      setIsStreamingThinking(false)
      setIsSeparateApisProcessing(false)
      setStreamingMessageId(null)
      setPendingRelatedData([])
      setAnswerComplete(false)
      setRawDataComplete(false)
      setAnswerCompleteData(null)
      setStreamingCharts([])
    }

    if (chatId === null && chatIdChanged && !isInitialMount) {
      // Chat ID changed to null (user clicked "New Chat") - clear messages
      clearChat()
    } else if (chatId && chatDetailData?.messages) {
      // Load messages from existing chat, restoring related data for assistant messages
      const loadedMessages = chatDetailData.messages.map((msg) => {
        const baseMessage: Message = {
          id: msg.id,
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          createdAt: new Date(msg.created_at),
        }

        // For assistant messages, restore relatedData, charts, and messageType from metadata
        if (msg.role === 'assistant' && msg.metadata) {
          const metadata = msg.metadata as {
            related_data?: Array<{ answer: string; UIDs: (string | number)[] }>
            charts?: import('@/api/agent/ama.types').AnalyticsChartItem[]
            message_type?: string
          }

          const hasRelatedData = metadata.related_data && metadata.related_data.length > 0
          const hasCharts = metadata.charts && metadata.charts.length > 0

          if (hasRelatedData || hasCharts) {
            return {
              ...baseMessage,
              ...(hasRelatedData && { relatedData: metadata.related_data }),
              ...(hasCharts && { analyticsCharts: metadata.charts }),
              messageType: metadata.message_type || (hasRelatedData ? 'final_answer_with_related_data' : 'final_answer')
            } as Message & { relatedData?: any; messageType?: string }
          }
        }

        return baseMessage
      })
      setMessages(loadedMessages)
    }
  }, [chatId, chatDetailData, clearChat])

  // Filter state - applied vs draft (draft changes require explicit apply)
  const getInitialFilters = useCallback(() => ({
    selectedDataset: '',
    selectedSentiments: ['Positive', 'Neutral', 'Negative'],
    selectedCategories: [] as string[],
    selectedProducts: [] as string[],
    selectedBrands: [] as string[],
    selectedDatasets: [] as string[],
    timeRange: 'all-time',
    dateRange: undefined as DateRange | undefined,
    selectedAnswerStyle: 'CMRS Guidelines',
    selectedWorkerOption: 'Default 10x',
    selectedModel: AmaModelProvider.AUTO_ROUTING
  }), [])

  const [appliedFilters, setAppliedFilters] = useState(getInitialFilters)
  const [draftFilters, setDraftFilters] = useState(getInitialFilters)
  const [isApplyingFilters, setIsApplyingFilters] = useState(false)

  // Extract individual filter values (applied)
  const selectedDataset = appliedFilters.selectedDataset
  const selectedSentiments = appliedFilters.selectedSentiments
  const selectedCategories = appliedFilters.selectedCategories
  const selectedProducts = appliedFilters.selectedProducts
  const selectedBrands = appliedFilters.selectedBrands
  // Use external selectedDatasets from parent (sidebar) if provided
  const selectedDatasets = externalSelectedDatasets ?? appliedFilters.selectedDatasets
  const timeRange = appliedFilters.timeRange
  const dateRange = appliedFilters.dateRange
  const selectedAnswerStyle = appliedFilters.selectedAnswerStyle
  const selectedWorkerOption = appliedFilters.selectedWorkerOption
  const selectedModel = appliedFilters.selectedModel

  // Draft values (used for UI controls)
  const draftSelectedSentiments = draftFilters.selectedSentiments
  const draftSelectedCategories = draftFilters.selectedCategories
  const draftSelectedProducts = draftFilters.selectedProducts
  const draftSelectedBrands = draftFilters.selectedBrands
  // Use external selectedDatasets for draft too (managed by sidebar)
  const draftDateRange = draftFilters.dateRange
  const draftSelectedAnswerStyle = draftFilters.selectedAnswerStyle
  // const draftSelectedWorkerOption = draftFilters.selectedWorkerOption
  const draftSelectedModel = draftFilters.selectedModel

  // Helper functions to update individual draft filter values
  const setSelectedSentiments = useCallback((value: string[]) => {
    setDraftFilters(prev => ({ ...prev, selectedSentiments: value }))
  }, [])

  const setSelectedCategories = useCallback((value: string[]) => {
    setDraftFilters(prev => ({ ...prev, selectedCategories: value }))
  }, [])

  const setSelectedProducts = useCallback((value: string[]) => {
    setDraftFilters(prev => ({ ...prev, selectedProducts: value }))
  }, [])

  const setSelectedBrands = useCallback((value: string[]) => {
    setDraftFilters(prev => ({ ...prev, selectedBrands: value }))
  }, [])

  const setDateRange = useCallback((value?: DateRange) => {
    setDraftFilters(prev => ({ ...prev, dateRange: value }))
  }, [])

  const setSelectedAnswerStyle = useCallback((value: string) => {
    setDraftFilters(prev => ({ ...prev, selectedAnswerStyle: value }))
  }, [])

  const setSelectedWorkerOption = useCallback((value: string) => {
    setDraftFilters(prev => ({ ...prev, selectedWorkerOption: value }))
  }, [])

  const setSelectedModel = useCallback((value: AmaModelProvider) => {
    // Auto-apply model selection immediately (no need to click "Update filters")
    setDraftFilters(prev => ({ ...prev, selectedModel: value }))
    setAppliedFilters(prev => ({ ...prev, selectedModel: value }))
  }, [])

  const hasFilterChanges = useMemo(() => {
    const normalizeFilters = (input: typeof appliedFilters) => ({
      ...input,
      selectedSentiments: [...input.selectedSentiments].sort(),
      selectedCategories: [...input.selectedCategories].sort(),
      selectedProducts: [...input.selectedProducts].sort(),
      selectedBrands: [...input.selectedBrands].sort(),
      selectedDatasets: [...input.selectedDatasets].sort(),
      dateRange: input.dateRange
        ? {
            from: input.dateRange.from ? input.dateRange.from.getTime() : null,
            to: input.dateRange.to ? input.dateRange.to.getTime() : null,
          }
        : null,
      selectedModel: input.selectedModel,
    })

    return JSON.stringify(normalizeFilters(appliedFilters)) !== JSON.stringify(normalizeFilters(draftFilters))
  }, [appliedFilters, draftFilters])

  const handleApplyFilters = useCallback(() => {
    if (!hasFilterChanges) {
      return
    }
    setIsApplyingFilters(true)
    setAppliedFilters({ ...draftFilters })
  }, [draftFilters, hasFilterChanges])

  useEffect(() => {
    if (isApplyingFilters) {
      const timer = setTimeout(() => setIsApplyingFilters(false), 300)
      return () => clearTimeout(timer)
    }
  }, [isApplyingFilters])

  const [selectedResponseFormat, setSelectedResponseFormat] = useState<AmaResponseFormat>(AmaResponseFormat.JSON)
  const [brandsInitialized, setBrandsInitialized] = useState(false)
  const [datasetsInitialized, setDatasetsInitialized] = useState(false)
  const [filtersInitialized, setFiltersInitialized] = useState(false)
  const [useStreamingThinking, setUseStreamingThinking] = useState(true) // Enable by default to avoid timeouts
  const [useStreamlitStyleAPI, setUseStreamlitStyleAPI] = useState(true) // NEW: Toggle for Streamlit-style API


  // Ref to track dataset changes
  const previousDatasetRef = React.useRef<string>('')

  // Messages container ref
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const [streamingThinkingContent, setStreamingThinkingContent] = useState('')
  const [currentThinkingTitle, setCurrentThinkingTitle] = useState('')
  const [pendingThinkingTitles, setPendingThinkingTitles] = useState<string[]>([])
  const [isProcessingTitleQueue, setIsProcessingTitleQueue] = useState(false)
  const [isSeparateApisProcessing, setIsSeparateApisProcessing] = useState(false)
  const [isStreamingThinking, setIsStreamingThinking] = useState(false)
  const [isRealTimeThinkingOpen, setIsRealTimeThinkingOpen] = useState(false)

  // NEW: State for real-time answer streaming
  const [streamingAnswerContent, setStreamingAnswerContent] = useState('')
  const [isStreamingAnswer, setIsStreamingAnswer] = useState(false)
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null)

  // State for temporarily storing related data until assistant message is created
  const [pendingRelatedData, setPendingRelatedData] = useState<any[]>([])

  // Analytics tool mode and chart streaming state
  const [chartsEnabled, setChartsEnabled] = useState(false)
  const [isToolDropdownOpen, setIsToolDropdownOpen] = useState(false)
  const [streamingCharts, setStreamingCharts] = useState<AnalyticsChartItem[]>([])

  // State to track streaming completion events
  const [answerComplete, setAnswerComplete] = useState(false)
  const [rawDataComplete, setRawDataComplete] = useState(false)
  const [answerCompleteData, setAnswerCompleteData] = useState<any>(null)

  // Helper function to detect API overload/rate limit errors
  const isAPIOverloadError = useCallback((message: string) => {
    if (!message) return false
    const errorMessage = message.toLowerCase()
    return (errorMessage.includes('error generating response') ||
      errorMessage.includes('error')) &&
      (errorMessage.includes('503 unavailable') ||
        errorMessage.includes('model is overloaded') ||
        errorMessage.includes('429 resource_exhausted') ||
        errorMessage.includes('overloaded') ||
        errorMessage.includes('try again later'))
  }, [])

  // Helper function to get a friendly error message
  const getFriendlyErrorMessage = useCallback(() => {
    const messages = [
      "I'm experiencing high demand right now. Please try again in a few moments, or consider reducing the processing complexity in your settings. 🚀",
      "Things are quite busy at the moment! Please give it another try in a minute or two. You might also try switching to a lighter processing mode. ✨",
      "Currently experiencing heavy traffic! Please wait a moment before trying again, or consider adjusting your settings for faster processing. 🌟",
      "The system is working hard right now! Please try again shortly, or reduce the processing intensity in your settings. 🔧"
    ]
    return messages[Math.floor(Math.random() * messages.length)]
  }, [])

  // Function to finalize message when both events complete
  const finalizeStreamingMessage = useCallback(() => {

    if (!answerComplete || !answerCompleteData) {
      return
    }

    setMessages(prevMessages => {
      return prevMessages.map(msg => {
        if (msg.isStreaming === true && msg.role === 'assistant') {
          let finalDataToUse = pendingRelatedData

          // Only use related data from backend — do not guess UIDs from answer text
          // Regex fallback previously matched arbitrary 6-digit numbers (dates, stats)
          // which led to "No Data Found" when those numbers were not real UIDs
          if (pendingRelatedData.length === 0) {
            finalDataToUse = []
          }

          return {
            ...msg,
            isStreaming: false,
            parts: [{
              type: 'text',
              text: msg.content
            }],
            relatedData: finalDataToUse,
            analyticsCharts: streamingCharts.length > 0 ? streamingCharts : undefined,
            messageType: finalDataToUse.length > 0 ? 'final_answer_with_related_data' : 'final_answer'
          } as Message & { relatedData?: any; messageType?: string }
        }
        return msg
      })
    })

    // Decrement quota after successful completion
    if (tenant?.id) {
      decrementQuotaMutation.mutate(undefined, {
        onError: (error) => {
          console.error('Failed to decrement quota:', error)
          // Don't throw error - quota decrement failure shouldn't break the UI
        },
        onSuccess: (data) => {
          console.log('Quota decremented successfully. Remaining quota:', data.amaQuota)
        }
      })
    }

    // Decrement credit quota based on token usage from classifier
    if (tenant?.id && answerCompleteData?.usage) {
      decrementCreditQuotaMutation.mutate({
        inputTokens: answerCompleteData.usage.input_tokens,
        outputTokens: answerCompleteData.usage.output_tokens,
      }, {
        onError: (error) => console.error('Failed to decrement credit quota:', error),
        onSuccess: (data) => console.log('Credit quota decremented. Remaining:', data.creditQuota)
      })
    }

    // Clear all completion states
    setAnswerComplete(false)
    setRawDataComplete(false)
    setAnswerCompleteData(null)
    setPendingRelatedData([])
    setStreamingCharts([])
    setIsStreamingAnswer(false)
    setStreamingAnswerContent('')
    setGlobalStreamingState(true)
    setIsSeparateApisProcessing(false)
    setIsRealTimeThinkingOpen(false)
    setStreamingThinkingContent('')

    // Clear streamingMessageId after delay
    setTimeout(() => {
      setStreamingMessageId(null)
    }, 1000)

    scrollToBottom()
  }, [answerComplete, rawDataComplete, answerCompleteData, pendingRelatedData, streamingCharts, decrementQuotaMutation, decrementCreditQuotaMutation, tenant])

  // Effect to trigger finalization when both events are complete or timeout
  useEffect(() => {
    if (answerComplete && rawDataComplete) {
      finalizeStreamingMessage()
    } else if (answerComplete && !rawDataComplete) {
      // If answer completes but no raw data after 10 seconds, proceed without it
      const timeout = setTimeout(() => {
        setRawDataComplete(true) // This will trigger finalization
      }, 10000)

      return () => clearTimeout(timeout)
    }
  }, [answerComplete, rawDataComplete, finalizeStreamingMessage])

  const [chatSettings, setChatSettings] = useState({
    model: selectedModel,
    responseFormat,
    classificationSchemaIds,
    documentIds,
    answerStyles: ['CMRS Guidelines'],  // Default answer styles
    maxWorkersKey: 'Default 10x',  // Default max workers
    enableDynamicThinking: true  // Enable dynamic thinking by default
  })

  // Sync chatSettings.model with applied selectedModel
  useEffect(() => {
    setChatSettings(prev => ({ ...prev, model: selectedModel }))
  }, [selectedModel])

  const chatMutation = useChatMutation()
  const enhancedChatMutation = useEnhancedChatMutation()
  const thinkingMutation = useThinkingMutation()

  // NEW: Streamlit-style APIs
  const streamlitChatMutation = useStreamlitStyleChatMutation()
  const { startStreaming, reconnectToStream, disconnectStream, cancelCurrentQuery } = useStreamlitStyleStreaming()

  // Computed state to determine if system is currently processing
  const isProcessing = useMemo(() => {
    return isSeparateApisProcessing ||
      isStreamingThinking ||
      isStreamingAnswer ||
      chatMutation.isPending ||
      enhancedChatMutation.isPending ||
      thinkingMutation.isPending ||
      streamlitChatMutation.isPending
  }, [
    isSeparateApisProcessing,
    isStreamingThinking,
    isStreamingAnswer,
    chatMutation.isPending,
    enhancedChatMutation.isPending,
    thinkingMutation.isPending,
    streamlitChatMutation.isPending
  ])

  // Reconnect to an active stream when navigating back to a chat
  useEffect(() => {
    const activeQueryId = chatDetailData?.active_query_id
    if (!activeQueryId || !chatDetailData) {
      console.log(`[Reconnect] No active_query_id for chat ${chatId} (active_query_id=${activeQueryId})`)
      return
    }

    console.log(`[Reconnect] Chat ${chatId} has active_query_id=${activeQueryId}, checking status...`)

    // Check if query is still active
    amaApiService.getQueryStatus(activeQueryId).then(({ status }) => {
      console.log(`[Reconnect] Query ${activeQueryId} status: ${status}`)
      if (status === 'queued' || status === 'processing') {
        console.log(`Reconnecting to active stream: ${activeQueryId}`)
        // Set UI to streaming state
        setIsSeparateApisProcessing(true)
        setStreamingThinkingContent('Starting analysis...')

        // Reconnect using same callbacks as regular streaming
        reconnectToStream(activeQueryId, {
          onThinkingStart: (message) => {
            setStreamingThinkingContent(message || 'Thinking...')
          },
          onThinkingUpdate: (message) => {
            setStreamingThinkingContent(message)
          },
          onSegmentProgress: (progress, total, message) => {
            const displayMessage = message || `Analyzing data... (${progress}/${total} data segments processed)`
            setStreamingThinkingContent(displayMessage)
          },
          onThinkingComplete: () => {
            setStreamingThinkingContent('Analysis completed, generating final answer...')
          },
          onAnalysisComplete: (message) => {
            setStreamingThinkingContent(message || 'Analysis complete, generating answer...')
          },
          onAnswerStart: () => {
            setIsRealTimeThinkingOpen(false)
            setStreamingThinkingContent('')
            setIsSeparateApisProcessing(false)
            setIsStreamingThinking(false)
            setIsStreamingAnswer(true)
            setStreamingAnswerContent('')

            const reconnectMessageId = `streaming-${Date.now()}`
            setStreamingMessageId(reconnectMessageId)

            const streamingMessage: Message = {
              id: reconnectMessageId,
              role: 'assistant',
              content: 'Generating final synthesis...',
              createdAt: new Date(),
              isStreaming: true
            } as Message & { relatedData?: any; messageType?: string }

            setMessages(prev => [...prev, streamingMessage])
          },
          onAnswerChunk: (content) => {
            setStreamingAnswerContent(prev => {
              const isFirstChunk = prev === ''
              const newContent = isFirstChunk ? content : prev + content

              setMessages(prevMessages => {
                return prevMessages.map(msg => {
                  if (msg.isStreaming === true && msg.role === 'assistant') {
                    return { ...msg, content: newContent }
                  }
                  return msg
                })
              })

              return newContent
            })

            setIsRealTimeThinkingOpen(false)
            setStreamingThinkingContent('')
            setIsSeparateApisProcessing(false)
          },
          onRawDataComplete: (rawData) => {
            let processedData: any[] = []

            if (rawData && rawData.data && Array.isArray(rawData.data)) {
              processedData = rawData.data
            } else if (Array.isArray(rawData)) {
              processedData = rawData
            } else if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
              const possibleArrayProps = Object.keys(rawData).filter(key => Array.isArray(rawData[key]))
              if (possibleArrayProps.length > 0) {
                processedData = rawData[possibleArrayProps[0]]
              }
            }

            if (processedData.length > 0) {
              const tableData = processedData.map((item: any, index: number) => ({
                answer: item.answer || 'Analysis result',
                UIDs: Array.isArray(item.UIDs) ? item.UIDs.map((uid: any) => String(uid)) : [],
                datasets: Array.isArray(item.datasets) ? item.datasets : [],
                chunk_index: index
              })).filter((item: any) => item.UIDs.length > 0)

              setPendingRelatedData(tableData)
            }

            setRawDataComplete(true)
          },
          onChartData: (charts) => {
            setStreamingCharts(charts)
          },
          onAnswerComplete: (data) => {
            setAnswerComplete(true)
            setAnswerCompleteData(data)

            if (data?._complete || data?._stream_end) {
              setRawDataComplete(true)
            }

            // Refetch chat to get the final saved message
            queryClient.invalidateQueries({ queryKey: [CHAT_DETAIL_QUERY_KEY, chatId] })
          },
          onCancelled: () => {
            setStreamingThinkingContent('')
            setIsSeparateApisProcessing(false)
            setIsRealTimeThinkingOpen(false)
            setIsStreamingThinking(false)
            setIsStreamingAnswer(false)
            setStreamingAnswerContent('')
          },
          onError: (error) => {
            console.error('Reconnection stream error:', error)
            setStreamingThinkingContent('')
            setIsSeparateApisProcessing(false)
            setIsRealTimeThinkingOpen(false)
            setIsStreamingThinking(false)
            setIsStreamingAnswer(false)
            setStreamingAnswerContent('')
          },
        })
      } else if (status === 'completed') {
        // Query finished while we were away - refetch to get saved answer
        queryClient.invalidateQueries({ queryKey: [CHAT_DETAIL_QUERY_KEY, chatId] })
      }
    }).catch(() => {
      // Status check failed - don't reconnect
    })
  }, [chatId, chatDetailData?.active_query_id])

  // Model options with aliases (matching cmrs-poc)
  const modelsData = {
    data: [
      { value: AmaModelProvider.CMRS_CLASSIFIER, label: MODEL_ALIASES['cmrs-classifier'] },
      { value: AmaModelProvider.AUTO_ROUTING, label: 'Auto Routing' },
      // { value: AmaModelProvider.GEMINI3PROPREVIEW, label: 'Advanced Thinking (preview)' },
      // { value: AmaModelProvider.GEMINI25PRO, label: 'Thinking' },
      { value: AmaModelProvider.GEMINI3FLASH, label: 'Thinking' },
      { value: AmaModelProvider.GEMINI25FLASH, label: 'Fast' },
      { value: AmaModelProvider.GEMINI25FLASHLITE, label: 'Basic' },
    ]
  }

  // Answer style options (matching FastAPI implementation)
  const answerStyleOptions = [
    { value: 'CMRS Guidelines', label: 'CMRS Guidelines' },
    { value: 'Standard', label: 'Standard' }
  ]

  // Worker options (matching cmrs-poc MAX_WORKER_OPTIONS)
  const workerOptions = [
    { value: 'Dynamic', label: 'Dynamic' },
    { value: 'Standard', label: 'Standard (1x)' },
    { value: 'Default 10x', label: 'Default (10x)' },
    { value: 'MAX 20x', label: 'MAX 20x' },
    { value: 'MAX 40x', label: 'MAX 40x' },
    { value: 'MAX 80x', label: 'MAX 80x' },
    { value: 'MAX 100x', label: 'MAX 100x' },
    { value: 'MAX 200x', label: 'MAX 200x' },
    { value: 'MAX 400x', label: 'MAX 400x' },
  ]
  const modelsLoading = false

  // Removed datasetsQuery since we now use a fixed dataset with brand filtering

  // Dataset filters query - fetch filter options scoped to selected datasets
  // When datasets are selected, categories/products/brands are filtered to only show values from those datasets
  // Always refetch on mount to ensure fresh data when landing on AMA page
  const { data: datasetFilters, isLoading: filtersLoading } = useDatasetFiltersQuery(
    // Pass selected datasets (from sidebar or local state) to scope filter options
    // Empty array = show all options, specific datasets = show only options from those datasets
    selectedDatasets.length > 0 ? selectedDatasets : undefined,
    {
      staleTime: 5 * 60 * 1000, // 5 minutes - refetch if data is stale
      gcTime: 60 * 60 * 1000, // 1 hour - keep filter options cached longer
      refetchOnWindowFocus: false, // Don't refetch when returning to tab
      refetchOnMount: 'always', // Always refetch on component mount
      retry: 1, // Minimal retries for filter loading
    }
  )


  // When the user changes selected datasets, the scope of available
  // categories/products/brands shifts. Reset init flags so the effect
  // below re-applies defaults against the new dataset scope; otherwise
  // stale selections from the previous dataset leak into chart filters
  // and can cause the backend to return total_rows = 0.
  const selectedDatasetsKey = useMemo(
    () => [...selectedDatasets].sort().join('|'),
    [selectedDatasets]
  )
  const prevSelectedDatasetsKeyRef = useRef(selectedDatasetsKey)
  React.useEffect(() => {
    if (prevSelectedDatasetsKeyRef.current !== selectedDatasetsKey) {
      prevSelectedDatasetsKeyRef.current = selectedDatasetsKey
      setFiltersInitialized(false)
      setBrandsInitialized(false)
      setDatasetsInitialized(false)
    }
  }, [selectedDatasetsKey])

  // Reset filters when dataset changes or when new filter options are loaded
  React.useEffect(() => {
    if (datasetFilters && !filtersLoading && !filtersInitialized) {
      const applyDatasetDefaults = (prev: typeof appliedFilters) => {
        const next = { ...prev }

        if (datasetFilters.sentiments && datasetFilters.sentiments.length > 0) {
          next.selectedSentiments = datasetFilters.sentiments
        }

        if (datasetFilters.categories) {
          next.selectedCategories = datasetFilters.categories
        }

        if (datasetFilters.products) {
          next.selectedProducts = datasetFilters.products
        }

        if (datasetFilters.brands) {
          next.selectedBrands = datasetFilters.brands
        }

        // Note: Do NOT auto-select all datasets - user must explicitly select
        // This prevents burning tokens with large queries

        return next
      }

      setDraftFilters(prev => applyDatasetDefaults(prev))
      setAppliedFilters(prev => applyDatasetDefaults(prev))

      setBrandsInitialized(true)
      setDatasetsInitialized(true)
      previousDatasetRef.current = selectedDataset
      setFiltersInitialized(true)
    }
  }, [datasetFilters, filtersLoading, selectedDataset, filtersInitialized])

  // Chart data query - always fetch charts when filters are ready
  // Charts are shown in the initial view and provide context for conversations
  const shouldFetchCharts = true
  const chartFilters = useMemo(() => {

    const filters: any = {
      timeRange,
      // Include explicit dateRange if user selected a calendar range
      dateRange: dateRange
        ? {
            // Use local date formatting (yyyy-MM-dd) instead of toISOString which converts to UTC and
            // can change the date for users in positive timezones. Use date-fns `format` to produce a
            // local date-only string that the backend expects.
            from: dateRange.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined,
            to: dateRange.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined,
          }
        : undefined,
    }

    // Only send sentiment filter when the user has narrowed the selection.
    // Sending all available values acts as a positive filter that excludes
    // unclassified rows (NULL sentiment), which under-counts total_rows.
    if (selectedSentiments && selectedSentiments.length > 0 &&
        !isAllSelected(selectedSentiments, datasetFilters?.sentiments)) {
      filters.sentiments = selectedSentiments
    }

    // Only send category filter when the user has narrowed the selection
    if (selectedCategories && selectedCategories.length > 0 &&
        !isAllSelected(selectedCategories, datasetFilters?.categories)) {
      filters.categories = selectedCategories
    }

    // Only send product filter when the user has narrowed the selection
    if (selectedProducts && selectedProducts.length > 0 &&
        !isAllSelected(selectedProducts, datasetFilters?.products)) {
      filters.products = selectedProducts
    }

    // Only send brand filter when the user has narrowed the selection
    if (selectedBrands && selectedBrands.length > 0 &&
        !isAllSelected(selectedBrands, datasetFilters?.brands)) {
      filters.brands = selectedBrands
    }

    // Always send datasets filter — this scopes to the correct dataset(s)
    // and the backend validates against approved identifiers
    if (datasetFilters?.datasets && datasetFilters.datasets.length > 0) {
      filters.datasets = selectedDatasets && selectedDatasets.length > 0
        ? selectedDatasets
        : datasetFilters.datasets
    }

    return filters
  }, [timeRange, dateRange, selectedSentiments, selectedCategories, selectedProducts, selectedBrands, selectedDatasets, datasetFilters])

  // Check if all filters are properly initialized
  const allFiltersReady = useMemo(() => {

    if (filtersLoading || !datasetFilters || !filtersInitialized || !brandsInitialized || !datasetsInitialized) {
      return false
    }

    // Check if categories are ready (either no categories available, or some are selected)
    const categoriesReady = !datasetFilters.categories || datasetFilters.categories.length === 0 ||
      (selectedCategories && selectedCategories.length > 0)

    // Check if products are ready (either no products available, or some are selected)
    const productsReady = !datasetFilters.products || datasetFilters.products.length === 0 ||
      (selectedProducts && selectedProducts.length > 0)

    // Check if brands are ready (either no brands available, or some are selected)
    const brandsReady = !datasetFilters.brands || datasetFilters.brands.length === 0 ||
      (selectedBrands && selectedBrands.length > 0)

    // Check if datasets are ready (either no datasets available, or some are selected)
    const datasetsReady = !datasetFilters.datasets || datasetFilters.datasets.length === 0 ||
      (selectedDatasets && selectedDatasets.length > 0)

    const result = categoriesReady && productsReady && brandsReady && datasetsReady

    return result
  }, [filtersLoading, datasetFilters, filtersInitialized, brandsInitialized, datasetsInitialized, selectedCategories, selectedProducts, selectedBrands, selectedDatasets])

  const { data: chartsData, isLoading: chartsLoading, error: chartsError } = useDatasetChartsQuery(chartFilters, {
    enabled: shouldFetchCharts && allFiltersReady,
    staleTime: 5 * 60 * 1000, // 5 minutes - refetch if data is stale
    gcTime: 30 * 60 * 1000, // 30 minutes - keep chart data in cache longer
    refetchOnWindowFocus: false, // Don't refetch when returning to tab
    refetchOnMount: 'always', // Always refetch on component mount
    retry: 2, // Reduce retry attempts to avoid delays
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
  })



  // Memoized streaming callback functions
  // Use refs to capture final values from streaming (avoid React state timing issues)
  const capturedThinkingRef = useRef('')
  const capturedResponseRef = useRef('')

  const onThinkingCallback = useCallback((content: string) => {
    setStreamingThinkingContent(content)
    capturedThinkingRef.current = content // Capture in ref (immediate update)
  }, [])

  const onResponseCallback = useCallback((content: string) => {
    // Real-time response content received from stream API
    capturedResponseRef.current = content // Capture in ref (immediate update)
  }, [])

  const onCompleteCallback = useCallback((processingTime: number) => {
    // The streaming hook will provide the final content through its internal state
    // We'll handle the message creation in the useEffect that watches for completion
    // Don't clear streamingThinkingContent here - let the final message creation handle the transition
  }, [])

  const onErrorCallback = useCallback((error: string) => {
    const errorMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: `Error: ${error}`,
      createdAt: new Date(),
    }
    setMessages(prev => [...prev, errorMessage])
    setStreamingThinkingContent('')
  }, [])

  // Streaming chat hook
  const { streamChat, isStreaming, currentThinking, currentResponse, finalThinking, finalResponse, stopStreaming } = useStreamingChat({
    onThinking: onThinkingCallback,
    onResponse: onResponseCallback,
    onComplete: onCompleteCallback,
    onError: onErrorCallback
  })

  // Streaming thinking hook - real SSE implementation
  const createStreamingThinking = () => {
    const startStreaming = (request: any, callbacks: any) => {

      let aborted = false
      let reader: ReadableStreamDefaultReader<Uint8Array> | null = null

      const startStream = async () => {
        try {
          const response = await fetch('http://localhost:3001/ama/thinking/stream', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'text/plain',
            },
            body: JSON.stringify(request),
          })

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`)
          }

          if (!response.body) {
            throw new Error('No response body for streaming')
          }

          reader = response.body.getReader()
          const decoder = new TextDecoder()

          const processStream = async () => {
            try {
              while (true) {
                const { done, value } = await reader!.read()

                if (done || aborted) {
                  break
                }

                const text = decoder.decode(value, { stream: true })
                const lines = text.split('\n')

                for (const line of lines) {

                  if (line.startsWith('data: ')) {
                    try {
                      const jsonStr = line.substring(6)
                      const data = JSON.parse(jsonStr)

                      switch (data.type) {
                        case 'thinking_title':
                          callbacks.onThinkingTitle?.(data.content)
                          break
                        case 'complete':
                          callbacks.onComplete?.(data)
                          return
                        case 'error':
                          callbacks.onError?.(data.content)
                          return
                        default:
                          console.log('Unknown SSE event type:', data.type)
                      }
                    } catch (e) {
                      console.error('Failed to parse SSE data:', line, e)
                    }
                  }
                }
              }
            } catch (error) {
              if (!aborted) {
                console.error('Error reading stream:', error)
                callbacks.onError?.(error instanceof Error ? error.message : 'Stream reading error')
              }
            }
          }

          await processStream()

          // Fallback: If stream ends without explicit complete event, trigger completion
          if (!aborted) {
            callbacks.onComplete?.({ processingTime: 0, fallback: true })
          }

        } catch (error) {
          console.error('Error in thinking stream:', error)
          callbacks.onError?.(error instanceof Error ? error.message : 'Unknown error')
        }
      }

      startStream()

      return () => {
        aborted = true
        if (reader) {
          reader.cancel()
        }
      }
    }
    return { startStreaming }
  }

  const { startStreaming: startThinkingStream } = createStreamingThinking()

  // Process thinking title queue with delays
  const processThinkingTitleQueue = useCallback(async (titles: string[]) => {
    if (isProcessingTitleQueue || titles.length === 0) return

    setIsProcessingTitleQueue(true)

    // Only show the first and last title to reduce re-renders
    if (titles.length === 1) {
      setCurrentThinkingTitle(titles[0])
      await new Promise(resolve => setTimeout(resolve, 800))
    } else if (titles.length > 1) {
      // Show first title
      setCurrentThinkingTitle(titles[0])
      await new Promise(resolve => setTimeout(resolve, 800))

      // Show last title directly (skip intermediate titles to improve performance)
      setCurrentThinkingTitle(titles[titles.length - 1])
      await new Promise(resolve => setTimeout(resolve, 800))
    }

    setIsProcessingTitleQueue(false)
    setPendingThinkingTitles([]) // Clear the queue
  }, [isProcessingTitleQueue])

  // Effect to process pending titles
  React.useEffect(() => {
    if (pendingThinkingTitles.length > 0 && !isProcessingTitleQueue) {
      processThinkingTitleQueue([...pendingThinkingTitles])
    }
  }, [pendingThinkingTitles, isProcessingTitleQueue, processThinkingTitleQueue])

  // Note: Streaming completion is now handled in the dual API flow above

  // Memoized multiselect options
  const sentimentOptions = useMemo(() => {
    if (datasetFilters?.sentiments) {
      return datasetFilters.sentiments.map(sentiment => ({
        label: sentiment,
        value: sentiment
      }))
    }
    // Fallback to hardcoded options
    return [
      { label: 'Positive', value: 'Positive' },
      { label: 'Neutral', value: 'Neutral' },
      { label: 'Negative', value: 'Negative' },
    ]
  }, [datasetFilters?.sentiments])

  const categoryOptions = useMemo(() => {
    if (datasetFilters?.categories) {
      return datasetFilters.categories.map(category => ({
        label: category,
        value: category
      }))
    }
    // Fallback to hardcoded options
    return [
      { label: 'Customer Experience', value: 'Customer Experience' },
      { label: 'Service Quality', value: 'service' },
      { label: 'Product Features', value: 'features' },
      { label: 'Pricing', value: 'pricing' },
      { label: 'Customer Support', value: 'support' },
    ]
  }, [datasetFilters?.categories])

  const productOptions = useMemo(() => {
    if (datasetFilters?.products) {
      return datasetFilters.products.map(product => ({
        label: product,
        value: product
      }))
    }
    // Fallback to hardcoded options
    return [
      { label: 'Credit Cards', value: 'cards' },
      { label: 'Loans', value: 'loans' },
      { label: 'Savings Accounts', value: 'savings' },
      { label: 'Investment Products', value: 'investment' },
    ]
  }, [datasetFilters?.products])

  const brandOptions = useMemo(() => {
    if (!datasetFilters?.brands) return []

    // Use brands directly from API response
    const availableBrands = datasetFilters.brands

    // Auto-deselect any selected brands that are no longer available (draft state only)
    if (draftSelectedBrands && draftSelectedBrands.length > 0) {
      const validSelectedBrands = draftSelectedBrands.filter(brand =>
        availableBrands.includes(brand)
      )

      if (validSelectedBrands.length !== draftSelectedBrands.length) {
        setSelectedBrands(validSelectedBrands)
      }
    }

    return availableBrands.map(brand => ({
      label: brand,
      value: brand
    }))
  }, [datasetFilters?.brands, draftSelectedBrands, setSelectedBrands])

  // Helper function to extract bullet list data
  const extractBulletList = useCallback((data: unknown): string[] => {
    if (!data) return []

    if (typeof data === 'string') {
      // If it's a string, split by common bullet point indicators
      return data
        .split(/[•\-\*\n]/)
        .map(item => item.trim())
        .filter(item => item.length > 0)
    }

    if (Array.isArray(data)) {
      return data
        .map(item => typeof item === 'string' ? item.trim() : String(item).trim())
        .filter(item => item.length > 0)
    }

    if (typeof data === 'object' && data !== null) {
      // Try to extract array values from the object
      const values = Object.values(data as Record<string, unknown>)
      const stringValues = values
        .filter(val => typeof val === 'string' || Array.isArray(val))
        .flatMap(val => Array.isArray(val) ? val : [val])
        .map(item => String(item).trim())
        .filter(item => item.length > 0)
      return stringValues
    }

    return []
  }, [])

  // Validation logic for required filters
  const validateFilters = useCallback((): { isValid: boolean; message: string } => {
    const errors: string[] = []

    // Check brand selection (at least 1 required if brands are available)
    if (datasetFilters?.brands && datasetFilters.brands.length > 0 && (!selectedBrands || selectedBrands.length === 0)) {
      errors.push('At least 1 brand must be selected')
    }

    // Check sentiment selection (at least 1 required)
    if (!selectedSentiments || selectedSentiments.length === 0) {
      errors.push('At least 1 sentiment must be selected')
    }

    // Check category selection (at least 1 required if categories are available)
    if (datasetFilters?.categories && datasetFilters.categories.length > 0 && (!selectedCategories || selectedCategories.length === 0)) {
      errors.push('At least 1 category must be selected')
    }

    // Check product selection (at least 1 required if products are available)
    if (datasetFilters?.products && datasetFilters.products.length > 0 && (!selectedProducts || selectedProducts.length === 0)) {
      errors.push('At least 1 product must be selected')
    }

    // Check dataset selection (at least 1 required if datasets are available)
    if (datasetFilters?.datasets && datasetFilters.datasets.length > 0 && (!selectedDatasets || selectedDatasets.length === 0)) {
      errors.push('At least 1 dataset must be selected')
    }

    return {
      isValid: errors.length === 0,
      message: errors.join(', ')
    }
  }, [selectedBrands, selectedSentiments, selectedCategories, selectedProducts, selectedDatasets, datasetFilters])

  // Memoized validation state
  const validationState = useMemo(() => validateFilters(), [validateFilters])

  // Auto-scroll to bottom function
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTo({
          top: messagesContainerRef.current.scrollHeight,
          behavior: 'smooth'
        })
      }
    }, 100) // Small delay to ensure DOM is updated
  }, [])

  const handleSubmit = useCallback(async (event?: { preventDefault?: () => void }) => {
    event?.preventDefault()

    // Check if system is processing - use the comprehensive isProcessing state
    if (!input.trim() || isProcessing) {
      return
    }

    // Validate filters before submission
    const validation = validateFilters()
    if (!validation.isValid) {
      console.error('Filter validation failed:', validation.message)
      // Don't show alert since we have better UI feedback now
      return
    }

    // Check quota before submission
    if (quotaData && quotaData.amaQuota <= 0) {
      toast.error('AMA quota exceeded. Please upgrade your plan to continue.')
      return
    }

    if (creditQuotaData && creditQuotaData.creditQuota <= 0) {
      toast.error('Credit quota exceeded. Please upgrade your plan to continue.')
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      createdAt: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    const currentInput = input
    setInput('')

    // Clear previous related data when starting a new question
    // clearGlobalRelatedData()
    setPendingRelatedData([])  // Clear pending related data from previous question

    // Reset completion flags for new streaming session
    setAnswerComplete(false)
    setRawDataComplete(false)
    setAnswerCompleteData(null)

    // Auto-scroll to bottom after submitting question
    scrollToBottom()

    try {
      // Convert messages back to AMA format for the API
      const amaHistory: AmaMessage[] = messages
        .filter(msg => msg.role === 'user' || msg.role === 'assistant')
        .map(msg => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content
        }))

      // Include filter values in context - only include filters that have available options
      const filters: any = {
        dataset: selectedDataset,
        responseFormat: selectedResponseFormat,
        timeRange,
        // If the user selected an explicit date range provide it as a single object
        dateRange: dateRange
          ? {
              from: dateRange.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined,
              to: dateRange.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined,
            }
          : undefined,
      }

      // Only send filters when the user has narrowed the selection (not all selected).
      // Sending all available values as a positive filter excludes unclassified rows.
      if (selectedSentiments && selectedSentiments.length > 0 &&
          !isAllSelected(selectedSentiments, datasetFilters?.sentiments)) {
        filters.sentiments = selectedSentiments
      }

      if (selectedCategories && selectedCategories.length > 0 &&
          !isAllSelected(selectedCategories, datasetFilters?.categories)) {
        filters.categories = selectedCategories
      }

      if (selectedProducts && selectedProducts.length > 0 &&
          !isAllSelected(selectedProducts, datasetFilters?.products)) {
        filters.products = selectedProducts
      }

      if (selectedBrands && selectedBrands.length > 0 &&
          !isAllSelected(selectedBrands, datasetFilters?.brands)) {
        filters.brands = selectedBrands
      }

      // Only include datasets if they are available in the dataset AND some are selected
      if (datasetFilters?.datasets && datasetFilters.datasets.length > 0 && selectedDatasets.length > 0) {
        filters.datasets = selectedDatasets
      }

      // Include tool mode in filters so backend can route accordingly
      if (chartsEnabled) {
        filters.toolMode = 'analytics'
      }

      const filterContext = {
        ...context,
        filters
      }

      // Clear streaming charts for new request
      setStreamingCharts([])

      // Check if we should use Streamlit-style API
      if (useStreamlitStyleAPI) {
        setIsSeparateApisProcessing(true)
        setIsRealTimeThinkingOpen(true)
        setStreamingThinkingContent('Thinking...')

        try {
          const streamlitRequest = {
            question: currentInput,
            history: amaHistory,
            model: chatSettings.model,
            responseFormat: selectedResponseFormat,
            classificationSchemaIds: chatSettings.classificationSchemaIds,
            documentIds: chatSettings.documentIds,
            context: {
              ...filterContext,
              answerStyle: chatSettings.answerStyles?.[0] || selectedAnswerStyle,
              maxWorkersKey: chatSettings.maxWorkersKey || selectedWorkerOption
            },
            includeThinking: true,
            answerStyle: chatSettings.answerStyles?.[0] || selectedAnswerStyle,
            answerStyles: chatSettings.answerStyles || [selectedAnswerStyle],  // Multi-select support
            maxWorkersKey: chatSettings.maxWorkersKey || selectedWorkerOption,
            enableDynamicThinking: chatSettings.enableDynamicThinking ?? true,  // Dynamic thinking
            // Chat history support
            chatId: chatId || undefined,
            userId: user?.id
          }

          // Debug logging for chat history
          console.log('[ChatHistory] Sending request with:', {
            chatId: streamlitRequest.chatId,
            userId: streamlitRequest.userId
          })

          // Use streaming version with progress callbacks
          const cleanup = startStreaming(streamlitRequest, {
            onThinkingStart: (message) => {
              setStreamingThinkingContent(message || 'Thinking...')
            },
            onThinkingUpdate: (message) => {
              // Check for API errors in thinking updates too
              if (isAPIOverloadError(message)) {
                setStreamingThinkingContent("Working through some technical challenges... please standby! 🔧")
              } else {
                setStreamingThinkingContent(message)
              }
            },
            onSegmentProgress: (progress, total, message) => {
              // Check for API errors in progress messages
              if (isAPIOverloadError(message)) {
                setStreamingThinkingContent(`Processing data... experiencing some high traffic, working through it! (${progress}/${total}) 🚀`)
              } else {
                // Use the server message if provided, otherwise create a default one
                const displayMessage = message || `Analyzing data... (${progress}/${total} data segments processed)`
                setStreamingThinkingContent(displayMessage)
              }
            },
            onThinkingComplete: () => {
              setStreamingThinkingContent('Analysis completed, generating final answer...')
            },
            onAnalysisComplete: (message) => {
              setStreamingThinkingContent(message || 'Analysis complete, generating answer...')
            },
            onAnswerStart: (message) => {

              // Set streaming state for related data display
              // setGlobalStreamingState(true)

              // CRITICAL: Hide ALL thinking displays to focus on streaming answer
              setIsRealTimeThinkingOpen(false)
              setStreamingThinkingContent('')
              setIsSeparateApisProcessing(false) // This will hide the thinking div
              setIsStreamingThinking(false) // Hide any other thinking states

              // Initialize streaming answer
              setIsStreamingAnswer(true)
              setStreamingAnswerContent('')

              // Create a temporary streaming message with initial loading message
              const streamingMessageId = `streaming-${Date.now()}`
              setStreamingMessageId(streamingMessageId)

              const loadingContent = message || 'Generating final synthesis...'

              const streamingMessage: Message = {
                id: streamingMessageId,
                role: 'assistant',
                content: loadingContent, // Start with loading message
                createdAt: new Date(),
                isStreaming: true
              } as Message & { relatedData?: any; messageType?: string }

              // Don't attach related data yet - wait until answer is complete

              setMessages(prev => [...prev, streamingMessage])
            },
            onAnswerChunk: (content) => {

              // Check for API overload errors and show friendly message
              if (isAPIOverloadError(content)) {

                const friendlyMessage = getFriendlyErrorMessage()

                // Update streaming content with friendly message
                setStreamingAnswerContent(friendlyMessage)
                setMessages(prevMessages => {
                  return prevMessages.map(msg => {
                    if (msg.isStreaming === true && msg.role === 'assistant') {
                      return { ...msg, content: friendlyMessage }
                    }
                    return msg
                  })
                })

                // Finalize the message as there won't be more chunks
                setIsStreamingAnswer(false)
                setMessages(prevMessages => {
                  return prevMessages.map(msg => {
                    if (msg.isStreaming === true && msg.role === 'assistant') {
                      return {
                        ...msg,
                        isStreaming: false,
                        content: friendlyMessage,
                        parts: [{
                          type: 'text',
                          text: friendlyMessage
                        }]
                      }
                    }
                    return msg
                  })
                })
                return
              }

              // Update streaming content and message in a single state update
              setStreamingAnswerContent(prev => {
                // For the first chunk, replace loading message completely
                const isFirstChunk = prev === ''
                const newContent = isFirstChunk ? content : prev + content

                // Update the streaming message in real-time
                setMessages(prevMessages => {
                  return prevMessages.map(msg => {
                    // Find the streaming message by checking isStreaming flag
                    if (msg.isStreaming === true && msg.role === 'assistant') {
                      return { ...msg, content: newContent }
                    }
                    return msg
                  })
                })

                return newContent
              })

              // Hide ALL thinking content once answer starts streaming
              setIsRealTimeThinkingOpen(false)
              setStreamingThinkingContent('')
              setIsSeparateApisProcessing(false) // Ensure thinking div is hidden
            },
            onAnswerComplete: (data) => {
              setAnswerComplete(true)
              setAnswerCompleteData(data)

              // If this is a complete/stream_end event (no raw data coming),
              // set rawDataComplete immediately to avoid 3-second timeout delay
              if (data?._complete || data?._stream_end) {
                setRawDataComplete(true)
              }
              return

              if (hasApiErrors) {
                // Count how many chunks failed
                const errorCount = data.segmentAnalysis.filter((segment: string) =>
                  segment.includes('ERROR:')
                ).length
                const totalChunks = data.chunks || data.segmentAnalysis.length

                // Show user-friendly error message with suggestions
                const errorMessage = `# ⚠️ Processing Partially Completed

The analysis encountered API rate limits or service unavailability. **${errorCount} out of ${totalChunks}** data segments couldn't be processed due to high server load.

## 💡 Suggestions to Improve Results:

### 🔧 **Reduce Processing Speed**
- Try changing the **Processing Speed** from "Default x10" to "Standard" or "Max 20x" to reduce server load
- Lower processing speeds help avoid rate limits

### 🎯 **Refine Your Filters**
- Apply more specific **Brand**, **Category**, or **Product** filters to reduce data volume
- Use **Sentiment** filters to focus on specific feedback types
- This reduces the amount of data being processed

### ⏰ **Retry During Off-Peak Hours**
- API servers may be less busy at different times
- Consider trying again in a few minutes

---

*${data.data || 'Some analysis was completed with available data segments.'}*`

                // Create message parts with error message
                const messageParts = [
                  {
                    type: 'text',
                    text: errorMessage
                  }
                ]

                // Add assistant message with error explanation
                const assistantMessage: Message = {
                  id: `assistant-${Date.now()}`,
                  role: 'assistant',
                  content: errorMessage,
                  createdAt: new Date(),
                  parts: messageParts
                }

                setMessages(prev => [...prev, assistantMessage])
                setIsSeparateApisProcessing(false)
                setIsRealTimeThinkingOpen(false)
                setStreamingThinkingContent('')
                return
              }

              // Use the synthesized comprehensive report directly from the backend
              let mainContent = ""
              let finalTableData = []

              // The backend now provides the complete synthesized report in data.data
              mainContent = data.data || "Analysis completed successfully."

              if (data.segmentAnalysis && data.segmentAnalysis.length > 0) {

                // SIMPLE APPROACH: Parse each segment as JSON directly
                const allParsedItems = [];

                for (let i = 0; i < data.segmentAnalysis.length; i++) {
                  const segment = data.segmentAnalysis[i];

                  try {
                    const parsedArray = JSON.parse(segment);

                    if (Array.isArray(parsedArray)) {
                      parsedArray.forEach(item => {
                        allParsedItems.push(item);
                      });
                    }
                  } catch (parseError) {
                  }
                }

                // Convert to final table format
                finalTableData = allParsedItems.map((item, index) => {

                  // The item might be a string that needs additional parsing, or an array
                  let actualItem = item;

                  // If it's a string, try to parse it as JSON first
                  if (typeof item === 'string') {
                    try {
                      const parsed = JSON.parse(item);
                      if (Array.isArray(parsed) && parsed.length > 0) {
                        actualItem = parsed[0];
                      } else {
                        actualItem = parsed;
                      }
                    } catch (e) {
                      actualItem = item;
                    }
                  } else if (Array.isArray(item) && item.length > 0) {
                    actualItem = item[0];
                  }


                  if (actualItem && actualItem.answer && actualItem.UIDs) {
                    let displayText = 'Analysis result';

                    if (typeof actualItem.answer === 'object') {
                      displayText = actualItem.answer.executive_summary ||
                        actualItem.answer.insight ||
                        actualItem.answer.trend ||
                        actualItem.answer.implication ||
                        'Analysis result';
                    } else if (typeof actualItem.answer === 'string') {
                      displayText = actualItem.answer;
                    }

                    const result = {
                      answer: displayText,
                      UIDs: Array.isArray(actualItem.UIDs) ? actualItem.UIDs.map(uid => String(uid)) : []
                    };

                    return result;
                  }

                  return null;
                }).filter(item => item !== null);

              }

              // Add header/footer if available
              if (data.header) {
                mainContent = `${data.header}\n\n${mainContent}`
              }
              if (data.footer) {
                mainContent = `${mainContent}\n\n${data.footer}`
              }

              // Create message parts
              const messageParts = []

              // Add thinking part if available
              const finalThinkingContent = data.thinking || streamingThinkingContent
              if (finalThinkingContent) {
                messageParts.push({
                  type: 'reasoning' as const,
                  reasoning: finalThinkingContent
                })
              }

              // Add main content
              messageParts.push({
                type: 'text',
                text: mainContent
              })

              // Create structured content for backward compatibility
              let structuredContent = mainContent
              if (finalTableData) {
                structuredContent += '\n\n---SAMPLE_TABLE_DATA---\n' + JSON.stringify(finalTableData)
              }

              // Create the final message
              const finalMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: structuredContent || 'No content available',
                parts: messageParts,
                createdAt: new Date(),
                originalResponse: data,
                thinking: finalThinkingContent,
                messageType: data.messageType,
                relatedData: finalTableData
              } as Message & { originalResponse: any; thinking: string; messageType?: string; relatedData?: any }

              setMessages(prev => [...prev, finalMessage])

              // Clear all thinking-related states
              setStreamingThinkingContent('')
              setIsSeparateApisProcessing(false)
              setIsRealTimeThinkingOpen(false)
              setCurrentThinkingTitle('')
              setIsStreamingThinking(false)

              // Reset the mutation state to ensure isPending becomes false
              streamlitChatMutation.reset()
            },
            onRawDataComplete: (rawData) => {
              // Process the raw data using the same logic as before
              let processedData = []

              if (rawData && rawData.data && Array.isArray(rawData.data)) {
                processedData = rawData.data
              } else if (Array.isArray(rawData)) {
                processedData = rawData
              } else if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
                const possibleArrayProps = Object.keys(rawData).filter(key => Array.isArray(rawData[key]))
                if (possibleArrayProps.length > 0) {
                  processedData = rawData[possibleArrayProps[0]]
                }
              }

              if (processedData.length > 0) {
                const tableData = processedData.map((item: any, index: number) => ({
                  answer: item.answer || 'Analysis result',
                  UIDs: Array.isArray(item.UIDs) ? item.UIDs.map((uid: any) => String(uid)) : [],
                  datasets: Array.isArray(item.datasets) ? item.datasets : [],
                  chunk_index: index
                }))
                  .filter((item: any) => item.UIDs.length > 0)

                setPendingRelatedData(tableData)
              }

              // Set the raw data completion flag
              setRawDataComplete(true)
            },
            onChartData: (charts) => {
              setStreamingCharts(charts)
            },
            onError: (error) => {
              console.error('❌ Streamlit-style API error:', error)

              // Show error in thinking content briefly before clearing
              setStreamingThinkingContent(`Error: ${error.message || error}`)

              // Clear states after a short delay to show the error
              setTimeout(() => {
                setStreamingThinkingContent('')
                setIsSeparateApisProcessing(false)
                setIsRealTimeThinkingOpen(false)
                setCurrentThinkingTitle('')
                setIsStreamingThinking(false)

                // Reset the mutation state
                streamlitChatMutation.reset()

                const errorMessage: Message = {
                  id: (Date.now() + 1).toString(),
                  role: 'assistant',
                  content: (() => {
                    const errorMsg = error.message || error;
                    if (errorMsg.includes('No data found with current filters')) {
                      return 'No data found with current filters. Please try adjusting your filter settings to include more data.';
                    }
                    return `I encountered an error while processing your request: ${errorMsg}. Please try again.`;
                  })(),
                  createdAt: new Date(),
                }
                setMessages(prev => [...prev, errorMessage])
              }, 2000)
            },
            onChatCreated: (newChatId: string) => {
              // A new chat was created - notify parent component
              if (onChatCreated) {
                onChatCreated(newChatId)
              }
            },
            onCancelled: () => {
              // Response was interrupted by user - clean up immediately
              console.log('🛑 Response interrupted by user')
              setStreamingThinkingContent('')
              setIsSeparateApisProcessing(false)
              setIsRealTimeThinkingOpen(false)
              setCurrentThinkingTitle('')
              setIsStreamingThinking(false)
              setIsStreamingAnswer(false)
              setStreamingAnswerContent('')
              streamlitChatMutation.reset()
            }
          })

          // Store cleanup function if needed for cancellation
          // Could be stored in a ref if we need to cancel mid-stream

        } catch (error: any) {
          console.error('❌ Streamlit-style API error:', error)

          // Clear all thinking-related states
          setStreamingThinkingContent('')
          setIsSeparateApisProcessing(false)
          setIsRealTimeThinkingOpen(false)
          setCurrentThinkingTitle('')
          setIsStreamingThinking(false)

          // Reset the mutation state
          streamlitChatMutation.reset()

          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: (() => {
              const errorMsg = (error as any)?.message || error?.toString() || 'Unknown error';
              if (errorMsg.includes('No data found with current filters')) {
                return 'No data found with current filters. Please try adjusting your filter settings to include more data.';
              }
              return 'I encountered an error while processing your request. Please try again.';
            })(),
            createdAt: new Date(),
          }
          setMessages(prev => [...prev, errorMessage])
        }
        return // Early return for Streamlit-style API
      }

      if (true) { // Always use streaming thinking
        try {
          // Clear previous content
          capturedThinkingRef.current = ''
          capturedResponseRef.current = ''
          setIsRealTimeThinkingOpen(false)
          setStreamingThinkingContent('') // Start with no content
          setCurrentThinkingTitle('')
          setPendingThinkingTitles([]) // Clear any pending titles
          setIsProcessingTitleQueue(false) // Reset queue processing

          // Show thinking indicator immediately
          setIsSeparateApisProcessing(true)
          setIsStreamingThinking(true)
          setCurrentThinkingTitle('thinking...')
          setIsRealTimeThinkingOpen(true)

          await new Promise((resolve, reject) => {
            const cleanupThinkingStream = startThinkingStream(
              {
                question: currentInput,
                history: amaHistory,
                model: chatSettings.model,
                responseFormat: selectedResponseFormat,
                classificationSchemaIds: chatSettings.classificationSchemaIds,
                documentIds: chatSettings.documentIds,
                context: filterContext,
                answerStyle: selectedAnswerStyle,
                maxWorkersKey: selectedWorkerOption
              },
              {
                onThinkingTitle: (title: string) => {
                  // Add title to queue for delayed display
                  setPendingThinkingTitles(prev => [...prev, title])
                },
                onComplete: (data) => {
                  setCurrentThinkingTitle('Finished thinking...')
                  setIsStreamingThinking(false)
                  resolve(data) // Resolve the promise when streaming completes
                },
                onError: (error: string) => {
                  setCurrentThinkingTitle('Error in thinking')
                  setIsStreamingThinking(false)
                  reject(new Error(error)) // Reject the promise on error
                }
              }
            )
          })

          // Only after thinking stream completes, make the chat API call
          // Decide whether to use enhanced or regular chat API
          const shouldUseEnhancedAPI = selectedAnswerStyle === 'CMRS Guidelines' ||
            selectedWorkerOption !== 'Standard' ||
            chatSettings.model.includes('no-thinking')

          let chatResponse

          if (shouldUseEnhancedAPI) {
            chatResponse = await enhancedChatMutation.mutateAsync({
              question: currentInput,
              history: amaHistory,
              model: chatSettings.model,
              responseFormat: selectedResponseFormat,
              classificationSchemaIds: chatSettings.classificationSchemaIds,
              documentIds: chatSettings.documentIds,
              context: filterContext,
              answerStyle: selectedAnswerStyle,
              maxWorkersKey: selectedWorkerOption
            })
          } else {
            chatResponse = await chatMutation.mutateAsync({
              question: currentInput,
              history: amaHistory,
              model: chatSettings.model,
              responseFormat: selectedResponseFormat,
              classificationSchemaIds: chatSettings.classificationSchemaIds,
              documentIds: chatSettings.documentIds,
              context: filterContext,
              answerStyle: selectedAnswerStyle,
              maxWorkersKey: selectedWorkerOption
            })
          }

          // Extract content from sequential API responses
          const finalThinkingContent = streamingThinkingContent || '' // Use the accumulated streaming content

          // Handle enhanced vs regular chat response format
          let chatData, header, footer, messageType, rawJsonData

          if (shouldUseEnhancedAPI) {
            // Enhanced API returns EnhancedChatResponse format
            chatData = chatResponse.success ? chatResponse.data : null
            header = chatResponse.header
            footer = chatResponse.footer
            messageType = chatResponse.messageType
            rawJsonData = chatResponse.raw_json_data
          } else {
            // Regular API returns AmaResponse format
            chatData = chatResponse.success ? chatResponse.data : null
          }

          // Handle enhanced message formats
          let mainContent, messageParts, finalTableData

          if (shouldUseEnhancedAPI && messageType === 'final_answer_with_related_data') {

            // chatData should be AdvancedMessageContent for enhanced responses
            if (typeof chatData === 'object' && chatData?.type === 'final_answer_with_related_data') {
              mainContent = chatData.main_text || 'Analysis completed successfully.'
              finalTableData = chatData.data // Related data items with UIDs

              // Add header/footer if available
              if (header) {
                mainContent = `${header}\n\n${mainContent}`
              }
              if (footer) {
                mainContent = `${mainContent}\n\n${footer}`
              }
            } else {
              // Fallback parsing for string responses
              const parsedResponse = parseResponse(chatData)
              mainContent = parsedResponse.explanation
              finalTableData = rawJsonData || parsedResponse.tableData
            }
          } else {
            // Regular response parsing
            const parsedResponse = parseResponse(chatData)
            mainContent = parsedResponse.explanation
            finalTableData = parsedResponse.tableData

            // Add additional sections to the content for regular responses
            if (parsedResponse.feedbackDetails.length > 0 || parsedResponse.overallAnalysis.length > 0) {
              mainContent += '\n\n---ADDITIONAL_DATA---\n'

              if (parsedResponse.feedbackDetails.length > 0) {
                mainContent += `FEEDBACK_DETAILS:${JSON.stringify(parsedResponse.feedbackDetails)}\n`
              }

              if (parsedResponse.overallAnalysis.length > 0) {
                mainContent += `OVERALL_ANALYSIS:${JSON.stringify(parsedResponse.overallAnalysis)}\n`
              }
            }

            // Only use actual table data from API response for regular responses
            if (parsedResponse.tableData) {
              mainContent += '\n\n---SAMPLE_TABLE_DATA---\n' + JSON.stringify(parsedResponse.tableData)
            }
          }

          // Create message parts with separate thinking and content sections
          messageParts = []

          // Add thinking part if available (collapsible)
          if (finalThinkingContent) {
            const reasoningPart = {
              type: 'reasoning' as const,
              reasoning: finalThinkingContent
            }
            messageParts.push(reasoningPart)
          }

          // Add main text content part
          messageParts.push({
            type: 'text',
            text: mainContent
          })

          // Create structured content for backward compatibility
          let structuredContent = mainContent

          // Add table data if available for backward compatibility
          if (finalTableData) {
            structuredContent += '\n\n---SAMPLE_TABLE_DATA---\n' + JSON.stringify(finalTableData)
          }

          // Create the final message with parts structure
          const finalMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: structuredContent || finalThinkingContent || 'No content available',
            parts: messageParts,
            createdAt: new Date(),
            // Store original response and enhanced data for processing
            originalResponse: chatData,
            thinking: finalThinkingContent,
            // Store enhanced response metadata
            messageType: messageType,
            relatedData: finalTableData
          } as Message & { originalResponse: any; thinking: string; messageType?: string; relatedData?: any }

          setMessages(prev => [...prev, finalMessage])

          // Clear the real-time thinking display and processing state
          setStreamingThinkingContent('')
          setIsSeparateApisProcessing(false)

        } catch (error) {
          // Handle error gracefully in production
          setStreamingThinkingContent('')
          setIsSeparateApisProcessing(false)

          // Show error message to user
          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: (() => {
              const errorMsg = (error as any)?.message || error?.toString() || 'Unknown error';
              if (errorMsg.includes('No data found with current filters')) {
                return 'No data found with current filters. Please try adjusting your filter settings to include more data.';
              }
              return 'I encountered an error while processing your request. Please try again.';
            })(),
            createdAt: new Date(),
          }
          setMessages(prev => [...prev, errorMessage])
        }
        return // Early return for separate APIs approach
      }

      // Regular chat mutation for non-streaming
      // Set initial thinking title
      setCurrentThinkingTitle('thinking...')

      const response = await chatMutation.mutateAsync({
        question: currentInput,
        history: amaHistory,
        model: chatSettings.model,
        responseFormat: selectedResponseFormat,
        classificationSchemaIds: chatSettings.classificationSchemaIds,
        documentIds: chatSettings.documentIds,
        context: filterContext,
        answerStyle: selectedAnswerStyle,
        maxWorkersKey: selectedWorkerOption
      })

      // Clear thinking title when done
      setCurrentThinkingTitle('')

      if (response.success) {
        const parsedResponse = parseResponse(response.data)

        // Create structured content that includes all sections
        let structuredContent = parsedResponse.explanation

        // Add thinking content if available
        // if (response.thinking) {
        //   structuredContent += '\n\n---THINKING_CONTENT---\n' + response.thinking
        // }

        // Add additional sections to the content in a way that can be parsed later
        if (parsedResponse.feedbackDetails.length > 0 || parsedResponse.overallAnalysis.length > 0) {
          structuredContent += '\n\n---ADDITIONAL_DATA---\n'

          if (parsedResponse.feedbackDetails.length > 0) {
            structuredContent += `FEEDBACK_DETAILS:${JSON.stringify(parsedResponse.feedbackDetails)}\n`
          }

          if (parsedResponse.overallAnalysis.length > 0) {
            structuredContent += `OVERALL_ANALYSIS:${JSON.stringify(parsedResponse.overallAnalysis)}\n`
          }
        }

        // Only use actual table data from API response, no sample generation
        if (parsedResponse.tableData) {
          // Use the table data from the actual API response
          structuredContent += '\n\n---SAMPLE_TABLE_DATA---\n' + JSON.stringify(parsedResponse.tableData)
        }

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: structuredContent,
          createdAt: new Date(),
          // Store original response for GPT-5 Nano detection
          originalResponse: response.data,
          thinking: undefined
        } as Message & { originalResponse: any; thinking?: string }

        setMessages(prev => [...prev, assistantMessage])
      } else {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `Error: ${response.error || 'Something went wrong'}`,
          createdAt: new Date(),
        }

        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${error instanceof Error ? error.message : 'Something went wrong'}`,
        createdAt: new Date(),
      }

      setMessages(prev => [...prev, errorMessage])
    }
  }, [input, chatMutation, messages, chatSettings, context, selectedDataset, selectedResponseFormat, timeRange, selectedSentiments, selectedCategories, selectedProducts, quotaData, creditQuotaData])

  // Helper function to extract table data from response
  const extractTableData = useCallback((dataRecord: Record<string, unknown>) => {
    // Priority order for UID-structured data: findings, table_data, then regular data arrays
    const uidFields = ['findings', 'table_data']

    for (const field of uidFields) {
      const fieldValue = dataRecord[field]
      if (Array.isArray(fieldValue) && fieldValue.length > 0) {
        // Check if this is UID-structured data (answer/UIDs format)
        const hasAnswerUIDStructure = fieldValue.some(item =>
          typeof item === 'object' && item !== null && 'answer' in item && 'UIDs' in item
        )
        if (hasAnswerUIDStructure) {
          return fieldValue
        }

        // If not UID-structured but has objects, still return it as table data
        const hasObjects = fieldValue.some(item => typeof item === 'object' && item !== null)
        if (hasObjects) {
          return fieldValue
        }
      }
    }

    // Look for other common table data fields
    const tableFields = ['data', 'results', 'records', 'items', 'entries', 'rows']

    for (const field of tableFields) {
      const fieldValue = dataRecord[field]
      if (Array.isArray(fieldValue) && fieldValue.length > 0) {
        const hasObjects = fieldValue.some(item => typeof item === 'object' && item !== null)
        if (hasObjects) {
          return fieldValue
        }
      }
    }

    return null
  }, [])

  const parseResponse = useCallback((data: unknown) => {
    if (typeof data === 'string') {
      return { explanation: data, insights: [], feedbackDetails: [], overallAnalysis: [], tableData: null }
    }

    if (typeof data === 'object' && data !== null) {
      // Handle structured JSON response
      if (Array.isArray(data)) {
        // Check if it's an array of objects (table data)
        const hasObjectItems = data.some(item => typeof item === 'object' && item !== null)

        if (hasObjectItems && data.length > 0) {
          // This looks like table data
          return {
            explanation: 'Here are the results:',
            insights: [],
            feedbackDetails: [],
            overallAnalysis: [],
            tableData: data
          }
        } else {
          const insights = data.map((item) => {
            if (typeof item === 'object' && item !== null && 'answer' in item) {
              return (item as { answer: string }).answer
            }
            return typeof item === 'string' ? item : JSON.stringify(item)
          })
          return { explanation: 'Here are the results:', insights, feedbackDetails: [], overallAnalysis: [], tableData: null }
        }
      }

      // Extract insights from various fields
      const insights: string[] = []
      const dataRecord = data as Record<string, unknown>

      // Add insights from different possible fields
      if (dataRecord.key_points) {
        const points = Array.isArray(dataRecord.key_points) ? dataRecord.key_points : [dataRecord.key_points]
        insights.push(...points.filter((p): p is string => p !== null && typeof p === 'string'))
      }

      if (dataRecord.key_insights) {
        const keyInsights = Array.isArray(dataRecord.key_insights) ? dataRecord.key_insights : [dataRecord.key_insights]
        insights.push(...keyInsights.filter((i): i is string => i !== null && typeof i === 'string'))
      }

      if (dataRecord.insights) {
        const dataInsights = Array.isArray(dataRecord.insights) ? dataRecord.insights : [dataRecord.insights]
        insights.push(...dataInsights.filter((i): i is string => i !== null && typeof i === 'string'))
      }

      // Skip findings here - we'll handle it as tableData below

      if (dataRecord.recommendations) {
        const recommendations = Array.isArray(dataRecord.recommendations) ? dataRecord.recommendations : [dataRecord.recommendations]
        insights.push(...recommendations.filter((r): r is string => r !== null && typeof r === 'string'))
      }

      if (dataRecord.points) {
        const points = Array.isArray(dataRecord.points) ? dataRecord.points : [dataRecord.points]
        insights.push(...points.filter((p): p is string => p !== null && typeof p === 'string'))
      }

      // Determine the main explanation text
      let explanation = ''

      // Priority order for explanation fields
      const explanationFields = [
        'explanation', 'summary', 'description', 'answer', 'response',
        'text', 'content', 'message', 'result'
      ]

      for (const field of explanationFields) {
        if (dataRecord[field] && typeof dataRecord[field] === 'string' && (dataRecord[field] as string).trim()) {
          explanation = (dataRecord[field] as string).trim()
          break
        }
      }

      // If no explanation found, try to create one from the data structure
      if (!explanation) {
        // Look for any descriptive text fields
        const textFields = Object.entries(dataRecord)
          .filter(([key, value]) =>
            typeof value === 'string' &&
            value.length > 10 &&
            !['key_insights', 'insights', 'key_points', 'findings', 'recommendations', 'points'].includes(key)
          )
          .map(([, value]) => value as string)

        if (textFields.length > 0) {
          explanation = textFields[0]
        } else if (insights.length > 0) {
          explanation = 'Here\'s what I found:'
        } else {
          explanation = 'I\'ve processed your request successfully.'
        }
      }

      // Extract feedback_details and overall_analysis
      const feedbackDetails = extractBulletList(dataRecord.feedback_details)
      const overallAnalysis = extractBulletList(dataRecord.overall_analysis)

      // Check if the object has data that could be rendered as a table
      const tableData = extractTableData(dataRecord)

      return {
        explanation,
        insights,
        feedbackDetails,
        overallAnalysis,
        tableData
      }
    }

    return { explanation: String(data), insights: [], feedbackDetails: [], overallAnalysis: [], tableData: null }
  }, [extractBulletList, extractTableData])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }, [])

  const stop = useCallback(() => {
    // 1. IMMEDIATELY cancel the stream (sync - don't await)
    cancelCurrentQuery()

    // 2. Stop ongoing chat mutations
    chatMutation.reset()
    enhancedChatMutation.reset()
    thinkingMutation.reset()
    streamlitChatMutation.reset()

    // 3. Stop legacy streaming operations
    stopStreaming()

    // 4. Clear ALL processing states
    setIsSeparateApisProcessing(false)
    setIsStreamingThinking(false)
    setIsStreamingAnswer(false)
    setIsRealTimeThinkingOpen(false)
    setCurrentThinkingTitle('')
    setStreamingThinkingContent('')
    setStreamingAnswerContent('')

    // 5. Convert any streaming message to regular message (keep partial response), mark it as interrupted, and attach any pending related data
    setMessages(prevMessages => {
      const updatedMessages = prevMessages.map((msg: Message & { interrupted?: boolean; relatedData?: unknown; messageType?: string }) => {
        // Convert streaming messages to regular messages (preserve partial response)
        if (msg.isStreaming) {
          const convertedMsg = {
            ...msg,
            isStreaming: false,
            interrupted: true,  // Mark as interrupted by user
            relatedData: pendingRelatedData && pendingRelatedData.length > 0 ? pendingRelatedData : undefined,
            messageType: pendingRelatedData && pendingRelatedData.length > 0 ? 'final_answer_with_related_data' : undefined
          } as Message & { interrupted?: boolean; relatedData?: unknown; messageType?: string }

          return convertedMsg
        }
        return msg
      })

      // Find the last user message and set cancelled flag
      let lastUserMessageIndex = -1
      for (let i = updatedMessages.length - 1; i >= 0; i--) {
        if (updatedMessages[i].role === 'user') {
          lastUserMessageIndex = i
          break
        }
      }

      if (lastUserMessageIndex !== -1) {
        const lastUserMessage = updatedMessages[lastUserMessageIndex]
        // Only mark as cancelled if not already marked
        if (!lastUserMessage.cancelled) {
          updatedMessages[lastUserMessageIndex] = {
            ...lastUserMessage,
            cancelled: true,
          }
        }
      }

      return updatedMessages
    })

    // 6. Clear streaming message ID
    setStreamingMessageId(null)

    // 7. Clear any pending related data
    setPendingRelatedData([])
    setAnswerComplete(false)
    setRawDataComplete(false)
    setAnswerCompleteData(null)
  }, [chatMutation, enhancedChatMutation, thinkingMutation, streamlitChatMutation, stopStreaming, cancelCurrentQuery, pendingRelatedData])

  // LEGACY: Helper function to format main response content with proper line breaks and formatting
  // REPLACED with MarkdownRenderer for proper markdown rendering
  const formatMainContent = useCallback((content: string) => {
    if (!content) return null

    // EMERGENCY :: cleanup - remove all :: patterns at the start
    content = content.replace(/::+/g, ':')
      .replace(/\s*::\s*/g, ': ')
      .replace(/([a-zA-Z])\s*::\s*/g, '$1: ')
      .replace(/([a-zA-Z])\s*::\s*([a-zA-Z])/g, '$1: $2')
      .replace(/^::\s*/g, '')
      .replace(/\s*::$/g, '')
      .replace(/Benefit Reduction::/g, 'Benefit Reduction:')
      .replace(/Inconsistent Benefit Application::/g, 'Inconsistent Benefit Application:')
      .replace(/Unfavorable Rates::/g, 'Unfavorable Rates:')
      .replace(/Specific Violation::/g, 'Specific Violation:')
      .replace(/Systemic Implication::/g, 'Systemic Implication:')

    // Split content into paragraphs and process each one
    const paragraphs = content.split(/\n\s*\n/)
    const formattedElements: React.ReactNode[] = []

    paragraphs.forEach((paragraph, paragraphIndex) => {
      const lines = paragraph.split('\n')
      const paragraphElements: React.ReactNode[] = []
      let skipNextLines = 0 // Track lines to skip due to table processing

      lines.forEach((line, lineIndex) => {
        // Skip lines that were already processed as part of a table
        if (skipNextLines > 0) {
          skipNextLines--
          return
        }
        let trimmedLine = line.trim()
        if (!trimmedLine) return

        // Clean up excessive markdown symbols and formatting artifacts
        trimmedLine = trimmedLine.replace(/^\*{3,}\s*/, '') // Remove *** at start
        trimmedLine = trimmedLine.replace(/\s*\*{3,}$/, '') // Remove *** at end
        trimmedLine = trimmedLine.replace(/^\-{2,}\s*/, '') // Remove -- at start
        trimmedLine = trimmedLine.replace(/\s*\-{2,}$/, '') // Remove -- at end
        // Comprehensive :: cleanup - remove all :: patterns
        trimmedLine = trimmedLine.replace(/^::\s*/, '') // Remove :: at start
        trimmedLine = trimmedLine.replace(/\s*::$/, '') // Remove :: at end
        trimmedLine = trimmedLine.replace(/::$/g, ':') // Replace trailing :: with single :
        trimmedLine = trimmedLine.replace(/\s*::\s*/g, ': ') // Replace :: in middle with single :
        trimmedLine = trimmedLine.replace(/::+/g, ':') // Replace multiple :: with single :
        trimmedLine = trimmedLine.replace(/^\s*[\-=]{3,}\s*$/, '') // Remove lines with only dashes or equals
        trimmedLine = trimmedLine.replace(/\\\s*$/, '') // Remove trailing backslashes
        // More aggressive cleanup - remove ALL ** that are not part of proper bold formatting
        if (!(/^\s*\*\*(.+?)\*\*\s*:?\s*$/.test(trimmedLine))) { // If not a standalone heading
          trimmedLine = trimmedLine.replace(/\*\*/g, '') // Remove all ** patterns
        }
        if (!trimmedLine) return

        // Handle markdown headers (#### Header, ### Header)
        if (/^#{1,6}\s+/.test(trimmedLine)) {
          const headerMatch = trimmedLine.match(/^(#{1,6})\s+(.+)$/)
          if (headerMatch) {
            const [, hashes, headerText] = headerMatch
            const level = hashes.length
            const headerSize = level <= 2 ? 'text-xl' : level <= 4 ? 'text-lg' : 'text-base'
            const marginTop = level <= 2 ? 'mt-8' : 'mt-6'
            const marginBottom = 'mb-4'

            paragraphElements.push(
              <div key={`${paragraphIndex}-${lineIndex}`} className={`${marginTop} ${marginBottom}`}>
                <h3 className={`text-gray-900 dark:text-gray-100 ${headerSize} font-semibold`}>{headerText}</h3>
              </div>
            )
            return
          }
        }

        // Handle horizontal rules/section dividers (---)
        if (/^\s*-{3,}\s*$/.test(trimmedLine)) {
          paragraphElements.push(
            <div key={`${paragraphIndex}-${lineIndex}`} className="my-8">
              <hr className="border-gray-300 dark:border-gray-600" />
            </div>
          )
          return
        }

        // Handle markdown tables - extract content and display as clean paragraph text
        if (trimmedLine.includes('|') && /^\s*\|.*\|\s*$/.test(trimmedLine)) {
          // This is a table row, collect ALL consecutive table lines from this paragraph
          const tableLines: string[] = []
          let linesProcessed = 0

          // Collect all table lines from current position onwards in this paragraph
          for (let i = lineIndex; i < lines.length; i++) {
            const currentLine = lines[i].trim()
            if (currentLine.includes('|') && !/^[\s\-—−–|]+$/.test(currentLine)) {
              // Only collect actual content lines (not separator lines with just dashes)
              tableLines.push(currentLine)
            } else if (currentLine.includes('|') || /^[\s\-—−–|]+$/.test(currentLine)) {
              // Skip separator lines but continue looking for more table content
              linesProcessed++
              continue
            } else if (currentLine === '') {
              // Empty line, continue looking
              linesProcessed++
              continue
            } else {
              // Not a table line, stop processing
              break
            }
            linesProcessed++
          }

          if (tableLines.length > 0) {
            // Extract unique text content from ALL table cells
            const allContent = new Set<string>() // Use Set to avoid duplicates

            tableLines.forEach(line => {
              // Split by | and clean up each cell
              const cells = line.split('|')
                .map(cell => cell.trim())
                .filter(cell => cell !== '')
                .map(cell => {
                  // Clean up all markdown and table formatting
                  return cell
                    .replace(/\*\*/g, '') // Remove bold markers
                    .replace(/[—−–\-]+/g, '') // Remove all types of dashes
                    .replace(/^\*+|\*+$/g, '') // Remove asterisks at start/end
                    .replace(/^•\s*/, '') // Remove bullet points
                    .replace(/^\|\s*|\s*\|$/g, '') // Remove remaining pipes
                    .replace(/\s+/g, ' ') // Clean multiple spaces
                    .trim()
                })
                .filter(cell => {
                  // Filter out empty, very short, or header-like content
                  return cell !== '' &&
                    cell.length > 3 &&
                    !cell.match(/^(strengths?|weaknesses?|opportunities|threats?)$/i)
                })

              cells.forEach(cell => allContent.add(cell)) // Add to set (no duplicates)
            })

            // Display as clean paragraph text - ONLY ONCE
            if (allContent.size > 0) {
              const cleanText = Array.from(allContent)
                .join(' ') // Join with spaces for natural paragraph flow
                .replace(/\s+/g, ' ') // Clean multiple spaces
                .replace(/\.\s*\./g, '.') // Clean up double periods
                .trim()

              if (cleanText && cleanText.length > 10) {
                paragraphElements.push(
                  <div key={`table-${paragraphIndex}`} className="text-gray-800 dark:text-gray-200 leading-relaxed mb-3">
                    {cleanText}
                  </div>
                )
              }
            }

            // Set skip counter to avoid processing the same table lines again
            skipNextLines = linesProcessed - 1
            return
          }
        }

        // Handle numbered items with bold text (1. **Title:** content)
        if (/^\s*\d+\.\s+\*\*(.+?)\*\*/.test(trimmedLine)) {
          const match = trimmedLine.match(/^\s*(\d+)\.\s+\*\*(.+?)\*\*:?\s*(.*)$/)
          if (match) {
            const [, number, title, content] = match
            paragraphElements.push(
              <div key={`${paragraphIndex}-${lineIndex}`} className="mb-4">
                <div className="flex items-start gap-3">
                  <div className="text-gray-600 dark:text-gray-400 font-medium text-lg min-w-[2rem]">{number}.</div>
                  <div>
                    <div className="text-gray-900 dark:text-gray-100 text-lg font-semibold mb-2">{title}</div>
                    {content && <div className="text-gray-800 dark:text-gray-200 leading-relaxed">{content}</div>}
                  </div>
                </div>
              </div>
            )
          }
        }
        // Handle standalone bold text as subheadings (**text:** or **text** or **1.0 text**)
        else if (/^\s*\*\*(.+?)\*\*\s*:?\s*$/.test(trimmedLine)) {
          const match = trimmedLine.match(/^\s*\*\*(.+?)\*\*\s*:?\s*$/)
          if (match) {
            paragraphElements.push(
              <div key={`${paragraphIndex}-${lineIndex}`} className="mb-3 mt-5">
                <h3 className="text-gray-900 dark:text-gray-100 text-lg font-semibold">{match[1]}</h3>
              </div>
            )
            return // Important: return here to avoid processing as regular text
          }
        }
        // Handle bullet points with asterisks (* **text:** content)
        else if (/^\s*\*\s+/.test(line)) {
          const bulletContent = line.replace(/^\s*\*\s+/, '').trim()
          // Check for bold text within bullet points
          const formatted = bulletContent.replace(/\*\*(.+?)\*\*:?\s*/g, '<strong class="font-semibold text-gray-900 dark:text-gray-100">$1:</strong> ').replace(/::/g, ':')
          paragraphElements.push(
            <div key={`${paragraphIndex}-${lineIndex}`} className="flex items-start gap-3 mb-3 ml-6">
              <div className="w-1.5 h-1.5 bg-gray-600 dark:bg-gray-400 rounded-full flex-shrink-0 mt-2.5"></div>
              <div className="text-gray-800 dark:text-gray-200 leading-relaxed" dangerouslySetInnerHTML={{ __html: formatted }} />
            </div>
          )
        }
        // Handle regular numbered lists (1. content without bold)
        else if (/^\s*\d+\.\s+/.test(line) && !/\*\*/.test(line)) {
          const listContent = line.replace(/^\s*\d+\.\s+/, '').trim()
          const number = line.match(/^\s*(\d+)\./)?.[1]
          paragraphElements.push(
            <div key={`${paragraphIndex}-${lineIndex}`} className="flex items-start gap-3 mb-3 ml-4">
              <div className="text-gray-600 dark:text-gray-400 font-medium min-w-[2rem]">{number}.</div>
              <div className="text-gray-800 dark:text-gray-200 leading-relaxed">{listContent}</div>
            </div>
          )
        }
        // Handle regular text with bold formatting
        else {
          // Clean up remaining markdown artifacts
          let cleanedLine = trimmedLine
          // Remove standalone asterisks that aren't part of bold formatting
          cleanedLine = cleanedLine.replace(/^\*+\s*$/, '') // Remove lines with only asterisks
          // Comprehensive :: cleanup - remove all :: patterns
          cleanedLine = cleanedLine.replace(/\s*::\s*/g, ': ') // Replace :: with single :
          cleanedLine = cleanedLine.replace(/::$/g, ':') // Replace trailing :: with single :
          cleanedLine = cleanedLine.replace(/^::\s*/g, '') // Remove :: at start
          cleanedLine = cleanedLine.replace(/\s*::$/g, '') // Remove :: at end
          cleanedLine = cleanedLine.replace(/::+/g, ':') // Replace multiple :: with single :
          // Clean up excessive dashes in content
          cleanedLine = cleanedLine.replace(/\s*--\s*/g, ' — ') // Replace -- with em dash
          // Remove trailing backslashes
          cleanedLine = cleanedLine.replace(/\\\s*$/, '')
          // Clean up extra asterisks around bold text but preserve the bold formatting
          cleanedLine = cleanedLine.replace(/\*{3,}([^*]+)\*{3,}/g, '**$1**')
          // More aggressive cleanup - if this isn't meant to be a bold section, remove all **
          if (!cleanedLine.match(/\*\*[^*]+\*\*/)) { // If no proper bold text found
            cleanedLine = cleanedLine.replace(/\*\*/g, '') // Remove all ** patterns
          }

          if (!cleanedLine.trim()) return

          const formatted = cleanedLine.replace(/\*\*(.+?)\*\*:?\s*/g, '<strong class="font-semibold text-gray-900 dark:text-gray-100">$1</strong> ').replace(/::/g, ':')
          paragraphElements.push(
            <div key={`${paragraphIndex}-${lineIndex}`} className="text-gray-800 dark:text-gray-200 leading-relaxed mb-3" dangerouslySetInnerHTML={{ __html: formatted }} />
          )
        }
      })

      if (paragraphElements.length > 0) {
        formattedElements.push(
          <div key={paragraphIndex} className="mb-6">
            {paragraphElements}
          </div>
        )
      }
    })

    return <div className="space-y-2">{formattedElements}</div>
  }, [])

  // Note: formatThinkingContent removed - now using unified ThinkingSection component

  // Helper function to parse structured content (handles both text and JSON formats)
  const parseStructuredContent = useCallback((content: string) => {
    // Look for markers with flexible line breaks
    const thinkingIndex = content.indexOf('---THINKING_CONTENT---')
    const additionalDataIndex = content.indexOf('---ADDITIONAL_DATA---')
    const sampleTableIndex = content.indexOf('---SAMPLE_TABLE_DATA---')

    let mainContent = content
    let thinkingContent: string | null = null
    let feedbackDetails: string[] = []
    let overallAnalysis: string[] = []
    let tableData = null
    let insights: string[] = []

    // Handle thinking content first
    if (thinkingIndex !== -1) {
      const nextIndex = Math.min(
        ...[additionalDataIndex, sampleTableIndex].filter(i => i > thinkingIndex && i !== -1)
      )
      const endIndex = nextIndex === Infinity ? content.length : nextIndex

      mainContent = content.slice(0, thinkingIndex).trim()
      // Find the end of the marker line (accounting for varying line breaks)
      const thinkingStartIndex = content.indexOf('\n', thinkingIndex) + 1 || thinkingIndex + '---THINKING_CONTENT---'.length
      thinkingContent = content.slice(thinkingStartIndex, endIndex).trim()
    }

    // Check if mainContent is JSON format
    const trimmedMainContent = mainContent.trim()
    if (trimmedMainContent.startsWith('{') || trimmedMainContent.startsWith('[')) {
      try {
        const jsonData = JSON.parse(trimmedMainContent)

        // Parse the JSON response using existing parseResponse logic
        const parsed = parseResponse(jsonData)

        // Update mainContent with formatted explanation
        mainContent = parsed.explanation || 'Analysis completed successfully.'

        // Extract additional data from parsed JSON
        if (parsed.feedbackDetails && parsed.feedbackDetails.length > 0) {
          feedbackDetails = parsed.feedbackDetails
        }
        if (parsed.overallAnalysis && parsed.overallAnalysis.length > 0) {
          overallAnalysis = parsed.overallAnalysis
        }
        if (parsed.insights && parsed.insights.length > 0) {
          insights = parsed.insights
        }
        if (parsed.tableData) {
          tableData = parsed.tableData
        }

      } catch (error) {
        // Keep mainContent as is for text formatting
      }
    }

    // Handle sample table data
    if (sampleTableIndex !== -1) {
      // Always slice main content to exclude table data section
      mainContent = content.slice(0, sampleTableIndex).trim()

      // Find the start of the actual data (after the marker and any line breaks)
      const tableStartIndex = content.indexOf('\n', sampleTableIndex) + 1 || sampleTableIndex + '---SAMPLE_TABLE_DATA---'.length
      const tableDataStr = content.slice(tableStartIndex).trim()
      try {
        tableData = JSON.parse(tableDataStr)
      } catch (error) {
        // Failed to parse table data
      }
    }

    // Handle additional data
    if (additionalDataIndex !== -1 && (sampleTableIndex === -1 || additionalDataIndex < sampleTableIndex)) {
      // Only update main content if we haven't already handled sample table data
      if (sampleTableIndex === -1) {
        mainContent = content.slice(0, additionalDataIndex).trim()
      }
      const endIndex = sampleTableIndex !== -1 ? sampleTableIndex : content.length
      const additionalData = content.slice(additionalDataIndex, endIndex)

      const feedbackMatch = additionalData.match(/FEEDBACK_DETAILS:(.+?)(?:\n|$)/)
      const analysisMatch = additionalData.match(/OVERALL_ANALYSIS:(.+?)(?:\n|$)/)

      try {
        if (feedbackMatch) {
          feedbackDetails = JSON.parse(feedbackMatch[1])
        }
        if (analysisMatch) {
          overallAnalysis = JSON.parse(analysisMatch[1])
        }
      } catch (error) {
        // Failed to parse additional data
      }
    }

    return {
      mainContent,
      thinkingContent,
      feedbackDetails,
      overallAnalysis,
      tableData,
      insights
    }
  }, [parseResponse])

  // Custom user message component with professional styling
  const UserMessageComponent = useCallback(({ message }: { message: Message & { cancelled?: boolean } }) => {
    return (
      <div className="flex justify-end mb-8">
        <div className="w-fit">
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-start justify-end gap-4">
              <div className="w-fit">
                <div className="bg-white rounded-xl px-4 py-3 border border-gray-200 shadow-sm">
                  <div className="text-gray-900 leading-relaxed font-medium text-base text-right">
                    {message.content}
                  </div>
                </div>
              </div>
            </div>
            {message.cancelled && (
              <div className="flex items-center gap-1.5 px-1 text-xs text-gray-400">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>Response interrupted by user</span>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }, [])

  // Custom assistant message component with professional styling
  const AssistantMessageComponent = useCallback(({ message, thinkingContent, feedbackDetails, overallAnalysis, tableData, mainContent, insights, isLatest }: {
    message: Message & { interrupted?: boolean }
    thinkingContent: string | null
    feedbackDetails: string[]
    overallAnalysis: string[]
    tableData: any
    mainContent: string
    insights?: string[]
    isLatest?: boolean
  }) => {
    // Local state for this message's thinking section
    const [isThinkingOpen, setIsThinkingOpen] = useState(false)
    // For streaming messages, show related data after completion; for others show by default
    const [showRelatedData, setShowRelatedData] = useState(!isLatest || (!message.isStreaming && !!tableData))
    const [isDownloadingRelatedData, setIsDownloadingRelatedData] = useState(false)
    const [downloadError, setDownloadError] = useState<string | null>(null)

    // Check if this message is currently streaming
    const isStreaming = message.isStreaming === true

    // Centralized check: tableData is non-empty (array with items or object with keys)
    const hasTableData = Array.isArray(tableData) ? tableData.length > 0 : !!tableData && Object.keys(tableData).length > 0

    // Automatically show related data when streaming completes and data is available
    useEffect(() => {
      if (!isStreaming && hasTableData) {
        setShowRelatedData(true)
      }
    }, [isStreaming, hasTableData])

    const relatedUIDs = useMemo(() => {
      if (!tableData) return [] as string[]
      const items = Array.isArray(tableData) ? tableData : [tableData]
      const uidSet = new Set<string>()

      items.forEach(item => {
        const rawUIDs = (item && (item.UIDs || (item as any).uids)) as any[] | undefined
        if (Array.isArray(rawUIDs)) {
          rawUIDs.forEach(uid => {
            if (uid !== null && uid !== undefined) {
              const uidStr = String(uid).trim()
              if (uidStr) {
                uidSet.add(uidStr)
              }
            }
          })
        }
      })

      return Array.from(uidSet)
    }, [tableData])

    const handleDownloadAllRelatedData = useCallback(async () => {
      if (relatedUIDs.length === 0) {
        setDownloadError('No related records available to download yet.')
        return
      }

      setDownloadError(null)
      setIsDownloadingRelatedData(true)

      try {
        const datasetName = selectedDataset || ''
        const response = await amaApiService.lookupUIDs(relatedUIDs, datasetName)

        if (!response?.success || !response?.data || response.data.length === 0) {
          setDownloadError('No data returned for the selected UIDs.')
          return
        }

        const csvContent = convertRowsToCSV(response.data)

        if (!csvContent) {
          setDownloadError('No data available to download.')
          return
        }

        const normalizedDataset = datasetName.toLowerCase().replace(/\s+/g, '-')
        const today = new Date().toISOString().split('T')[0]
        downloadCsvFile(csvContent, `related-data-${normalizedDataset}-${today}.csv`)
      } catch (error) {
        setDownloadError('Failed to download related data. Please try again.')
      } finally {
        setIsDownloadingRelatedData(false)
      }
    }, [relatedUIDs, selectedDataset])
    return (
      <div className="flex justify-start mb-8">
        <div className="max-w-4xl w-full">
          <div className="flex items-start gap-4">
            <div className="flex-1 max-w-3xl space-y-4">
              <div className="bg-white dark:bg-gray-900/80 px-3 py-5">
                {/* <div className="flex items-center gap-3 mb-4">
                  <div className="w-1.5 h-1.5 bg-indigo-600 dark:bg-indigo-400 rounded-full"></div>
                  <span className="text-xs font-medium text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                    Analysis
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    {message.createdAt.toLocaleTimeString()}
                  </span>
                </div> */}

                {/* Thinking Process Section - Using unified ThinkingSection */}
                {thinkingContent && (
                  <div className="mb-6">
                    <ThinkingSection
                      content={thinkingContent}
                      isOpen={isThinkingOpen}
                      onToggle={setIsThinkingOpen}
                      isProcessing={false}
                    />
                  </div>
                )}

                {/* Main Response Content */}
                <div className="max-w-none">
                  {isStreaming ? (
                    /* Show streaming content immediately without typing animation */
                    <div className="relative">
                      {/* Check if this is just the initial loading message */}
                      {mainContent.includes('Generating') || mainContent.includes('synthesis') ? (
                        /* Show loading state with spinner */
                        <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                          <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin"></div>
                          <span className="text-sm font-medium">{mainContent}</span>
                        </div>
                      ) : (
                        /* Show actual streaming content */
                        <>
                          <MarkdownRenderer>{mainContent.replace(/::/g, ':')}</MarkdownRenderer>
                          {streamingCharts.length > 0 && !mainContent.includes('```chart') && (
                            <AnalyticsInlineCharts charts={streamingCharts} />
                          )}
                          {/* Streaming indicator */}
                          <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                            <div className="flex space-x-1">
                              <div className="w-2 h-2 bg-current rounded-full animate-pulse"></div>
                              <div className="w-2 h-2 bg-current rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                              <div className="w-2 h-2 bg-current rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                            </div>
                            {/* <span>Streaming response...</span> */}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    /* DISABLED: Always show direct content without typing animation */
                    <div onClick={() => setShowRelatedData(true)}>
                      <MarkdownRenderer>{mainContent.replace(/::/g, ':')}</MarkdownRenderer>
                      {message.analyticsCharts && message.analyticsCharts.length > 0 && !mainContent.includes('```chart') && (
                        <AnalyticsInlineCharts charts={message.analyticsCharts} />
                      )}
                    </div>
                  )}
                </div>

                {/* Additional Data Sections - Hide during streaming and when interrupted */}
                {!isStreaming && !message.interrupted && showRelatedData && (insights && insights.length > 0 || feedbackDetails.length > 0 || overallAnalysis.length > 0 || tableData) && (
                  <div className="mt-2 space-y-4">

                    {/* Key Insights */}
                    {insights && insights.length > 0 && (
                      <Collapsible defaultOpen={true}>
                        <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 transition-colors py-2 group">
                          <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]:rotate-90" />
                          <span>💡 Key Insights ({insights.length})</span>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="mt-3 pl-6">
                            <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-4 border border-blue-200 dark:border-blue-800/50">
                              <div className="space-y-3">
                                {insights.map((insight, index) => (
                                  <div key={index} className="flex items-start gap-3">
                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0 mt-2" />
                                    <div className="text-sm text-blue-900 dark:text-blue-100 leading-relaxed">
                                      <MarkdownRenderer>{insight}</MarkdownRenderer>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                    {/* Feedback Details */}
                    {feedbackDetails.length > 0 && (
                      <Collapsible>
                        <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 transition-colors py-2 group">
                          <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]:rotate-90" />
                          <span>📋 Feedback Details ({feedbackDetails.length})</span>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="mt-3 pl-6">
                            <div className="bg-white dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                              <div className="space-y-3">
                                {feedbackDetails.map((detail, index) => (
                                  <div key={index} className="flex items-start gap-3">
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-500 flex-shrink-0 mt-2" />
                                    <div className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                                      <MarkdownRenderer>{detail}</MarkdownRenderer>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    )}

                    {/* Overall Analysis */}
                    {overallAnalysis.length > 0 && (
                      <Collapsible>
                        <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 transition-colors py-2 group">
                          <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]:rotate-90" />
                          <span>📊 Key Insights ({overallAnalysis.length})</span>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="mt-3 pl-6">
                            <div className="bg-indigo-50 dark:bg-indigo-950/30 rounded-xl p-4 border border-indigo-200 dark:border-indigo-800/50">
                              <div className="space-y-3">
                                {overallAnalysis.map((analysis, index) => (
                                  <div key={index} className="flex items-start gap-3">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0 mt-2" />
                                    <div className="text-sm text-indigo-900 dark:text-indigo-100 leading-relaxed">
                                      <MarkdownRenderer>{analysis}</MarkdownRenderer>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    )}

                    {/* Table Data */}
                    {tableData && (Array.isArray(tableData) ? tableData.length > 0 : Object.keys(tableData).length > 0) && (
                      <Collapsible defaultOpen={false}>
                        <CollapsibleTrigger className="flex items-center gap-2 border-rounded text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 transition-colors py-2 group">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                            <ChevronRight className="h-3 w-3 transition-transform group-data-[state=open]:rotate-90" />
                            Related data
                          </span>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="mt-3">
                            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                              <div className="flex items-center gap-3 mb-3">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="inline-flex items-center gap-2"
                                  onClick={handleDownloadAllRelatedData}
                                  disabled={isDownloadingRelatedData || relatedUIDs.length === 0}
                                >
                                  {isDownloadingRelatedData ? (
                                    <>
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                      Preparing CSV...
                                    </>
                                  ) : (
                                    <>
                                      <Download className="h-4 w-4" />
                                      Download All Related Data
                                    </>
                                  )}
                                </Button>
                                <span className="text-xs text-muted-foreground">
                                  {relatedUIDs.length > 0 ? `${relatedUIDs.length} UID${relatedUIDs.length === 1 ? '' : 's'} available` : 'No related records yet'}
                                </span>
                              </div>
                              {downloadError && (
                                <p className="text-xs text-red-500 mb-2">{downloadError}</p>
                              )}
                              <DataTable
                                data={tableData}
                                maxRows={20}
                                enableUIDLookup={true}
                                dataset={selectedDataset}
                              />
                            </div>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }, [selectedDataset])

  // State for thinking sections has been moved to the top of the component


  // Main message component selector
  const AmaMessageComponent = useCallback(({ message, isLatest }: { message: Message, isLatest?: boolean }) => {
    if (message.role === 'user') {
      return <UserMessageComponent message={message} />
    }

    // Check if this is a GPT-5 Nano response that should use SmartChatMessage
    const extendedMessage = message as Message & { originalResponse?: any; thinking?: string; messageType?: string; relatedData?: any }

    if (extendedMessage.originalResponse && chatSettings.model === 'gpt-5-nano') {

      // Convert to SmartChatMessage format
      const smartMessage = {
        success: true,
        data: extendedMessage.originalResponse,
        model: chatSettings.model,
        processingTime: 0,
        thinking: extendedMessage.thinking
      }

      return <SmartChatMessage message={smartMessage} />
    }

    // Check if message has parts array (new structured approach)
    if (message.parts && message.parts.length > 0) {
      // Extract thinking content from parts
      const thinkingPart = message.parts.find(part => part.type === 'reasoning')
      const textPart = message.parts.find(part => part.type === 'text')

      const thinkingContent = thinkingPart?.reasoning || ''
      const mainContent = textPart?.text || message.content || 'No content'

      // Use enhanced related data if available, otherwise parse from content
      let tableData = extendedMessage.relatedData
      let feedbackDetails: string[] = []
      let overallAnalysis: string[] = []
      let insights: string[] = []

      if (!tableData) {
        // Parse the structured content to extract table data and other sections
        const parsed = parseStructuredContent(mainContent)
        tableData = parsed.tableData
        feedbackDetails = parsed.feedbackDetails
        overallAnalysis = parsed.overallAnalysis
        insights = parsed.insights
      }

      // For enhanced responses with related data, treat related data as table data
      if (extendedMessage.messageType === 'final_answer_with_related_data' && extendedMessage.relatedData) {
        tableData = extendedMessage.relatedData
      }

      return (
        <AssistantMessageComponent
          message={message}
          thinkingContent={thinkingContent}
          feedbackDetails={feedbackDetails}
          overallAnalysis={overallAnalysis}
          tableData={tableData}
          mainContent={mainContent}
          insights={insights}
          isLatest={isLatest}
        />
      )
    }

    // Fallback to content parsing for backwards compatibility
    const parsed = parseStructuredContent(message.content)

    // Use relatedData from message if available (e.g., loaded from chat history), otherwise use parsed data
    const finalTableData = extendedMessage.relatedData || parsed.tableData

    return (
      <AssistantMessageComponent
        message={message}
        thinkingContent={parsed.thinkingContent}
        feedbackDetails={parsed.feedbackDetails}
        overallAnalysis={parsed.overallAnalysis}
        tableData={finalTableData}
        mainContent={parsed.mainContent}
        insights={parsed.insights}
        isLatest={isLatest}
      />
    )
  }, [parseStructuredContent, extractTableData, chatSettings.model])

  // Define filter options for MultiSelect components


  // const categoryOptions = useMemo(() => {
  //   if (!datasetFilters?.categories) return []
  //   return datasetFilters.categories.map(category => ({ value: category, label: category }))
  // }, [datasetFilters?.categories])

  // const productOptions = useMemo(() => {
  //   if (!datasetFilters?.products) return []
  //   return datasetFilters.products.map(product => ({ value: product, label: product }))
  // }, [datasetFilters?.products])

  // const datasetOptions = useMemo(() => {
  //   if (!datasetFilters?.datasets) return []
  //   return datasetFilters.datasets.map(dataset => ({ value: dataset, label: dataset }))
  // }, [datasetFilters?.datasets])

  // Validation state for form submission
  // const validationState = useMemo(() => {
  //   if (!allFiltersReady) {
  //     return { isValid: false, message: 'Loading filters...' }
  //   }

  //   const errors = []

  //   if (!selectedDatasets || selectedDatasets.length === 0) {
  //     errors.push('At least 1 dataset must be selected')
  //   }

  //   if (!selectedBrands || selectedBrands.length === 0) {
  //     errors.push('At least 1 brand must be selected')
  //   }

  //   if (!selectedSentiments || selectedSentiments.length === 0) {
  //     errors.push('At least 1 sentiment must be selected')
  //   }

  //   if (datasetFilters?.categories && datasetFilters.categories.length > 0 && (!selectedCategories || selectedCategories.length === 0)) {
  //     errors.push('At least 1 category must be selected')
  //   }

  //   if (datasetFilters?.products && datasetFilters.products.length > 0 && (!selectedProducts || selectedProducts.length === 0)) {
  //     errors.push('At least 1 product must be selected')
  //   }

  //   return {
  //     isValid: errors.length === 0,
  //     message: errors.join(', ')
  //   }
  // }, [allFiltersReady, selectedDatasets, selectedBrands, selectedSentiments, selectedCategories, selectedProducts, datasetFilters])

  return (
    <div className="relative flex h-full overflow-hidden">
      {/* Filter Drawer - Slides from Right */}
      <Sheet open={isFilterDrawerOpen} onOpenChange={setIsFilterDrawerOpen} modal={false}>
        <SheetContent side="right" className="w-80 sm:w-96 p-0 flex flex-col" onOpenAutoFocus={(e) => e.preventDefault()}>
          <SheetHeader className="px-4 py-4 border-b">
            <SheetTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">Filters</SheetTitle>
            <SheetDescription className="sr-only">Configure filters for your data analysis</SheetDescription>
          </SheetHeader>

          {/* Filter Content - Scrollable */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-6">
              {/* Answer Style Selection */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-foreground">Answer Style</label>
                <CustomSelect
                  value={draftSelectedAnswerStyle}
                  onValueChange={setSelectedAnswerStyle}
                  options={answerStyleOptions}
                  placeholder="Select answer style"
                  disabled={chatMutation.isPending || enhancedChatMutation.isPending}
                />
              </div>

              {/* Worker Options Selection - Hidden for now */}
              {/* <div className="space-y-3">
                <label className="text-sm font-medium text-foreground">Processing Speed</label>
                <CustomSelect
                  value={draftSelectedWorkerOption}
                  onValueChange={setSelectedWorkerOption}
                  options={workerOptions}
                  placeholder="Select processing speed"
                  disabled={chatMutation.isPending || enhancedChatMutation.isPending}
                />
              </div> */}

              <div className="space-y-3">
                <label className="text-sm font-medium text-foreground">Date Range</label>
                <DateRangePicker
                  value={draftDateRange}
                  onChange={setDateRange}
                  placeholder="Select date range"
                  className="w-full"
                />
              </div>

              {/* Brand Filter - Primary filter, shown first */}
              {filtersLoading ? (
                <div className="flex flex-col space-y-2 w-full">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    Brands (Secondary Filter)
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="w-full h-10 bg-muted rounded-md animate-pulse flex items-center px-3">
                    <span className="text-sm text-muted-foreground">{'Loading dataset(s)...'}</span>
                  </div>
                </div>
              ) : datasetFilters?.brands && datasetFilters.brands.length > 0 && (
                <div className="flex flex-col space-y-2 w-full">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    Brands (Secondary Filter)
                    <span className="text-red-500">*</span>
                  </label>
                  {brandsInitialized ? (
                    <>
                      <MultiSelect
                        key={`brands-v2-${brandOptions.length}`}
                        options={brandOptions}
                        onValueChange={setSelectedBrands}
                        defaultValue={draftSelectedBrands}
                        placeholder="Select brands (required)"
                        maxCount={4}
                        disabled={isProcessing}
                        className={`w-full ${(!draftSelectedBrands || draftSelectedBrands.length === 0) ? 'border-red-500 ring-1 ring-red-500' : ''} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                      />
                      {(!draftSelectedBrands || draftSelectedBrands.length === 0) && (
                        <p className="text-xs text-red-500">At least 1 brand must be selected</p>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-10 bg-muted rounded-md animate-pulse flex items-center px-3">
                      <span className="text-sm text-muted-foreground">Loading datasets...</span>
                    </div>
                  )}
                </div>
              )}

              {/* Sentiment Filter - Only show if sentiments are available */}
              {filtersLoading ? (
                <div className="flex flex-col space-y-2 w-full">
                  <label className="text-sm font-medium text-foreground">
                    Sentiment <span className="text-red-500">*</span>
                  </label>
                  <div className="w-full h-10 bg-muted rounded-md animate-pulse flex items-center px-3">
                    <span className="text-sm text-muted-foreground">Loading sentiments...</span>
                  </div>
                </div>
              ) : datasetFilters?.sentiments && datasetFilters.sentiments.length > 0 && (
                <div className="flex flex-col space-y-2 w-full">
                  <label className="text-sm font-medium text-foreground">
                    Sentiment <span className="text-red-500">*</span>
                  </label>
                  <MultiSelect
                    key={`sentiments-v2-${sentimentOptions.length}`}
                    options={sentimentOptions}
                    onValueChange={setSelectedSentiments}
                    defaultValue={draftSelectedSentiments}
                    placeholder="Select sentiments (required)"
                    maxCount={3}
                    disabled={isProcessing}
                    className={`w-full block ${(!draftSelectedSentiments || draftSelectedSentiments.length === 0) ? 'border-red-500 ring-1 ring-red-500' : ''} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                  {(!draftSelectedSentiments || draftSelectedSentiments.length === 0) && (
                    <p className="text-xs text-red-500">At least 1 sentiment must be selected</p>
                  )}
                </div>
              )}

              {/* Category Filter - Only show if categories are available */}
              {filtersLoading ? (
                <div className="flex flex-col space-y-2 w-full">
                  <label className="text-sm font-medium text-foreground">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <div className="w-full h-10 bg-muted rounded-md animate-pulse flex items-center px-3">
                    <span className="text-sm text-muted-foreground">Loading categories...</span>
                  </div>
                </div>
              ) : datasetFilters?.categories && datasetFilters.categories.length > 0 && filtersInitialized && (
                <div className="flex flex-col space-y-2 w-full">
                  <label className="text-sm font-medium text-foreground">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <MultiSelect
                    key={`categories-v2-${categoryOptions.length}`}
                    options={categoryOptions}
                    onValueChange={setSelectedCategories}
                    defaultValue={draftSelectedCategories}
                    placeholder="Select categories (required)"
                    maxCount={4}
                    disabled={isProcessing}
                    className={`w-full ${(!draftSelectedCategories || draftSelectedCategories.length === 0) ? 'border-red-500 ring-1 ring-red-500' : ''} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                  {(!draftSelectedCategories || draftSelectedCategories.length === 0) && (
                    <p className="text-xs text-red-500">At least 1 category must be selected</p>
                  )}
                </div>
              )}

              {/* Products Filter - Only show if products are available */}
              {filtersLoading ? (
                <div className="flex flex-col space-y-2 w-full">
                  <label className="text-sm font-medium text-foreground">
                    Products <span className="text-red-500">*</span>
                  </label>
                  <div className="w-full h-10 bg-muted rounded-md animate-pulse flex items-center px-3">
                    <span className="text-sm text-muted-foreground">Loading products...</span>
                  </div>
                </div>
              ) : datasetFilters?.products && datasetFilters.products.length > 0 && filtersInitialized && (
                <div className="flex flex-col space-y-2 w-full">
                  <label className="text-sm font-medium text-foreground">
                    Products <span className="text-red-500">*</span>
                  </label>
                  <MultiSelect
                    key={`products-v2-${productOptions.length}`}
                    options={productOptions}
                    onValueChange={setSelectedProducts}
                    defaultValue={draftSelectedProducts}
                    placeholder="Select products (required)"
                    maxCount={4}
                    disabled={isProcessing}
                    className={`w-full ${(!draftSelectedProducts || draftSelectedProducts.length === 0) ? 'border-red-500 ring-1 ring-red-500' : ''} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                  {(!draftSelectedProducts || draftSelectedProducts.length === 0) && (
                    <p className="text-xs text-red-500">At least 1 product must be selected</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Update Filters Button - Sticky at bottom */}
          <div className="p-4 border-t bg-white">
            <Button
              className="w-full justify-center"
              onClick={() => {
                handleApplyFilters()
                setIsFilterDrawerOpen(false)
              }}
              disabled={isApplyingFilters || !hasFilterChanges || isProcessing || filtersLoading}
            >
              {isApplyingFilters && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {isApplyingFilters ? 'Applying...' : 'Update Filters'}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full min-h-0">
        {/* Chat Header */}
        <div className="sticky top-0 z-20 bg-white border-b border-border/40">
          <div className="flex items-center justify-between px-4 py-3 pl-8">
            <div className="flex items-center gap-2">
              <img
                src="/images/snap-logo-dark.png"
                alt="CMRS Logo"
                className="h-6 w-auto object-contain"
                style={{ imageRendering: '-webkit-optimize-contrast' }}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsFilterDrawerOpen(true)}
                className="px-3 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-all duration-200 flex items-center gap-2"
                title="Open filters"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>

          {/* Settings Panel */}
          <Collapsible open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
            <CollapsibleContent className="border-b border-border/40">
              <div className="p-4 bg-white">
                <ChatSettings
                  settings={chatSettings}
                  onSettingsChange={setChatSettings}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* Chat Interface */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Messages Container */}
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto min-h-0">
            {messages.length > 0 ? (
              <ChatMessages messages={messages}>
                <div className="space-y-6 pb-8 pt-8 px-6 max-w-6xl mx-auto">
                  {messages.map((message, index) => {
                    // Check if this is the latest assistant message
                    const isLatestAssistant = message.role === 'assistant' &&
                      index === messages.length - 1

                    return (
                      <AmaMessageComponent
                        key={message.id || index}
                        message={message}
                        isLatest={isLatestAssistant}
                      />
                    )
                  })}

                  {/* Single thinking display - handles both streaming and regular modes */}
                  {(!isStreamingAnswer && (isSeparateApisProcessing || chatMutation.isPending || enhancedChatMutation.isPending || streamlitChatMutation.isPending)) && (
                    <div className="flex justify-start mb-8">
                      <div className="max-w-4xl w-full">
                        <div className="flex items-start gap-4">
                          <div className="flex-1 max-w-3xl">
                            {/* Always show simple thinking status line instead of collapsible section */}
                            <div className="dark:bg-gray-900/80 rounded-xl px-3 py-2 dark:border-gray-700/50">
                              <div className="flex items-center gap-3">
                                <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin"></div>
                                <div className="flex-1">
                                  <span className="text-sm text-gray-600 dark:text-gray-400">
                                    <strong>
                                      {useStreamlitStyleAPI && streamingThinkingContent
                                        ? streamingThinkingContent
                                        : currentThinkingTitle || 'Thinking...'
                                      }
                                    </strong>
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ChatMessages>
            ) : (
              <div className="h-full overflow-y-auto">
                <div className="max-w-6xl mx-auto px-6 py-8">
                  {/* Welcome Section */}
                  <div className="text-center mb-8">
                    <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                      I can help you analyze data, answer questions, and provide insights. What would you like to explore?
                    </p>
                  </div>

                  {/* Dataset Charts */}
                  {chartsData && chartsData.success ? (
                    <DatasetCharts
                      sentimentData={chartsData.sentiment_distribution}
                      categoryData={chartsData.top_categories}
                      productData={chartsData.top_products}
                      totalRows={chartsData.total_rows}
                      loading={chartsLoading}
                      error={chartsError?.message || chartsData.error}
                    />
                  ) : filtersLoading || chartsLoading ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Dataset Overview</h2>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            {filtersLoading ? 'Loading filters...' : 'Loading dataset statistics...'}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm min-h-[400px] flex items-center justify-center">
                            <div className="flex items-center gap-3">
                              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                              <span className="text-gray-600 dark:text-gray-400">
                                {filtersLoading ? 'Loading filters...' : 'Loading chart...'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : chartsError || (chartsData && !chartsData.success) ? (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-6">
                      <div className="flex items-center gap-3">
                        <div className="text-yellow-600">⚠️</div>
                        <div>
                          <h3 className="font-medium text-yellow-900 dark:text-yellow-100">Charts Unavailable</h3>
                          <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                            {chartsError?.message || chartsData?.error || 'Unable to load dataset charts at this time.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-800 rounded-xl p-6">
                      <div className="flex items-center gap-3">
                        <div className="text-gray-500">📊</div>
                        <div>
                          <h3 className="font-medium text-gray-900 dark:text-gray-100">Charts Ready</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            Dataset charts will appear here once filters are configured.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Related Data Display removed - now part of individual messages */}
          </div>

          {/* ChatGPT-style Input Form at bottom of main chat area */}
          <div className="flex-shrink-0 bg-white">
            <div className="px-4 py-4">
              <div className="max-w-3xl mx-auto">
                {/* Quota Warning Message */}
                {isQuotaLoading && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-700 text-center">
                      <strong>Loading quota information...</strong>
                    </p>
                  </div>
                )}

                <ChatForm
                  isPending={isProcessing || isQuotaLoading || !validationState.isValid || (quotaData && quotaData.amaQuota <= 0) || (creditQuotaData && creditQuotaData.creditQuota <= 0)}
                  handleSubmit={handleSubmit}
                  className="relative"
                >
                  {({ files, setFiles }) => (
                    <div className="relative bg-white border border-gray-200 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-200">
                      {/* Message Input */}
                      <MessageInput
                        value={input}
                        onChange={handleInputChange}
                        placeholder={
                          isQuotaLoading
                            ? "Loading quota information..."
                            : "Ask anything..."
                        }
                        className="border-0 bg-transparent rounded-t-2xl px-4 py-3 text-sm focus-visible:ring-0 focus-visible:ring-offset-0 resize-none min-h-[36px] pr-12"
                        stop={isProcessing ? stop : undefined}
                        isGenerating={isProcessing}
                        disabled={isProcessing || isQuotaLoading || (quotaData && quotaData.amaQuota <= 0) || (creditQuotaData && creditQuotaData.creditQuota <= 0)}
                      />

                      {/* Bottom toolbar row */}
                      <div className="flex items-center justify-between px-3 pb-3">
                        {/* Left side: Tool Selector */}
                        <div className="flex items-center gap-1.5">
                          <Popover open={isToolDropdownOpen} onOpenChange={setIsToolDropdownOpen}>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <PopoverTrigger asChild>
                                    <button
                                      type="button"
                                      disabled={isProcessing}
                                      aria-label="Add tools"
                                      className="flex items-center justify-center w-7 h-7 text-gray-500 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                      <Plus className="h-4 w-4" />
                                    </button>
                                  </PopoverTrigger>
                                </TooltipTrigger>
                                <TooltipContent>Add tools</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <PopoverContent side="top" align="start" sideOffset={4} className="w-48 rounded-xl p-0 py-1" onOpenAutoFocus={(e) => e.preventDefault()}>
                              <button
                                type="button"
                                onClick={() => {
                                  setChartsEnabled(!chartsEnabled)
                                  setIsToolDropdownOpen(false)
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 transition-colors ${
                                  chartsEnabled ? 'text-primary' : 'text-gray-700'
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <BarChart3 className="h-4 w-4" />
                                  <span>Charts</span>
                                </div>
                                {chartsEnabled && <Check className="h-4 w-4 flex-shrink-0" />}
                              </button>
                            </PopoverContent>
                          </Popover>

                          {chartsEnabled && (
                            <button
                              type="button"
                              onClick={() => setChartsEnabled(false)}
                              aria-label="Disable charts"
                              className="group inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-primary bg-primary/10 rounded-full transition-colors hover:bg-primary/15"
                            >
                              <BarChart3 className="h-3.5 w-3.5 shrink-0 group-hover:hidden" />
                              <X className="h-3.5 w-3.5 shrink-0 hidden group-hover:block" />
                              <span className="whitespace-nowrap">Charts</span>
                            </button>
                          )}
                        </div>

                        {/* Right side: Model Selector Dropdown */}
                        <Popover open={isModelDropdownOpen} onOpenChange={setIsModelDropdownOpen}>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              disabled={isProcessing}
                              className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <span>{modelsData.data.find(m => m.value === draftSelectedModel)?.label || 'Select Model'}</span>
                              <ChevronDown className={`h-3 w-3 transition-transform ${isModelDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>
                          </PopoverTrigger>

                          {/* Dropdown Menu - opens upward */}
                          <PopoverContent side="top" align="start" sideOffset={4} className="w-56 rounded-xl p-0 py-1" onOpenAutoFocus={(e) => e.preventDefault()}>
                            {modelsData.data.map((model) => (
                              <button
                                key={model.value}
                                type="button"
                                onClick={() => {
                                  setSelectedModel(model.value as AmaModelProvider)
                                  setIsModelDropdownOpen(false)
                                }}
                                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors ${
                                  draftSelectedModel === model.value ? 'text-primary bg-primary/5' : 'text-gray-700'
                                }`}
                              >
                                <span>{model.label}</span>
                                {draftSelectedModel === model.value && <Check className="h-4 w-4" />}
                              </button>
                            ))}
                          </PopoverContent>
                        </Popover>

                        {/* Dynamic Thinking Toggle Switch */}
{/*                         <div className="flex items-center gap-1.5">
                          <span className="text-xs text-gray-600">Dynamic Thinking</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={chatSettings.enableDynamicThinking ?? true}
                            onClick={() => setChatSettings(prev => ({ ...prev, enableDynamicThinking: !(prev.enableDynamicThinking ?? true) }))}
                            disabled={isProcessing}
                            className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                              chatSettings.enableDynamicThinking ?? true
                                ? 'bg-primary'
                                : 'bg-gray-300'
                            }`}
                          >
                            <span
                              className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                                chatSettings.enableDynamicThinking ?? true ? 'translate-x-3.5' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                        </div> */}
                      </div>
                    </div>
                  )}
                </ChatForm>

                {/* ChatGPT-style footer text */}
                {/* <>
                  {quotaData && (
                    <p className="text-center text-xs text-gray-500 mt-2 px-2">
                      Dear <strong>{tenant?.name || 'user'},</strong> you currently have {quotaData.amaQuota} questions{creditQuotaData ? <> and {creditQuotaData.creditQuota} credits</> : ''} remaining in your quota.
                    </p>
                  )}
                </> */}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
