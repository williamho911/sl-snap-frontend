import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ChatMessages, ChatForm } from '@/components/ui/chat'
import { MessageInput } from '@/components/ui/message-input'
import { type Message, ThinkingSection } from '@/components/ui/chat-message'
import SmartChatMessage from '@/components/ui/SmartChatMessage'
import { useChatMutation, useEnhancedChatMutation, useThinkingMutation, useDatasetChartsQuery, useDatasetFiltersQuery, useStreamlitStyleChatMutation, useStreamlitStyleStreaming } from '@/api/ama'
// import { useStreamingThinking } from '@/api/ama/ama.hooks.simple'
import { AmaMessage, AmaModelProvider, AmaResponseFormat } from '@/api/ama/ama.types'
import { useStreamingChat } from '@/api/ama/ama.streaming'
import { ChatSettings } from './chat-settings'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MultiSelect } from '@/components/multi-select'
import { CustomSelect } from '@/components/ui/custom-select'
import { DataTable } from './data-table'
import { DatasetCharts } from '@/components/charts/dataset-charts'
import { usePersistentFilters, type FilterState } from '@/hooks/use-persistent-state'
import TypingText from '@/components/ui/typing-text'

export interface ChatInterfaceProps {
  initialMessages?: AmaMessage[]
  model?: AmaModelProvider
  responseFormat?: AmaResponseFormat
  classificationSchemaIds?: string[]
  documentIds?: string[]
  context?: Record<string, unknown>
}

export function ChatInterface({
  initialMessages = [],
  model = AmaModelProvider.GEMINI25PRO,
  responseFormat = AmaResponseFormat.JSON,
  classificationSchemaIds = [],
  documentIds = [],
  context = {}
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

  const [messages, setMessages] = useState<Message[]>(convertToMessages(initialMessages))
  const [input, setInput] = useState('')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  
  // Use persistent state for filters to maintain state across tab switches
  const [persistentFilters, setPersistentFilters] = usePersistentFilters({
    selectedDataset: '2025-05-07 Data',
    selectedSentiments: ['positive', 'neutral', 'negative'],
    selectedCategories: [],
    selectedProducts: [],
    selectedBrands: [],
    timeRange: 'all-time',
    selectedAnswerStyle: 'Standard',
    selectedWorkerOption: 'Default x10'
  })
  
  // Extract individual filter values for backward compatibility
  const selectedDataset = persistentFilters.selectedDataset
  const selectedSentiments = persistentFilters.selectedSentiments
  const selectedCategories = persistentFilters.selectedCategories
  const selectedProducts = persistentFilters.selectedProducts
  const selectedBrands = persistentFilters.selectedBrands
  const timeRange = persistentFilters.timeRange
  const selectedAnswerStyle = persistentFilters.selectedAnswerStyle
  const selectedWorkerOption = persistentFilters.selectedWorkerOption
  
  // Helper functions to update individual filter values
  const setSelectedSentiments = useCallback((value: string[]) => {
    setPersistentFilters(prev => ({ ...prev, selectedSentiments: value }))
  }, [setPersistentFilters])
  
  const setSelectedCategories = useCallback((value: string[]) => {
    setPersistentFilters(prev => ({ ...prev, selectedCategories: value }))
  }, [setPersistentFilters])
  
  const setSelectedProducts = useCallback((value: string[]) => {
    setPersistentFilters(prev => ({ ...prev, selectedProducts: value }))
  }, [setPersistentFilters])
  
  const setSelectedBrands = useCallback((value: string[]) => {
    setPersistentFilters(prev => ({ ...prev, selectedBrands: value }))
  }, [setPersistentFilters])
  
  const setTimeRange = useCallback((value: string) => {
    setPersistentFilters(prev => ({ ...prev, timeRange: value }))
  }, [setPersistentFilters])
  
  const setSelectedAnswerStyle = useCallback((value: string) => {
    setPersistentFilters(prev => ({ ...prev, selectedAnswerStyle: value }))
  }, [setPersistentFilters])
  
  const setSelectedWorkerOption = useCallback((value: string) => {
    setPersistentFilters(prev => ({ ...prev, selectedWorkerOption: value }))
  }, [setPersistentFilters])
  
  const [selectedResponseFormat, setSelectedResponseFormat] = useState<AmaResponseFormat>(AmaResponseFormat.JSON)
  const [brandsInitialized, setBrandsInitialized] = useState(false)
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
  const [chatSettings, setChatSettings] = useState({
    model,
    responseFormat,
    classificationSchemaIds,
    documentIds
  })

  const chatMutation = useChatMutation()
  const enhancedChatMutation = useEnhancedChatMutation()
  const thinkingMutation = useThinkingMutation()
  
  // NEW: Streamlit-style APIs
  const streamlitChatMutation = useStreamlitStyleChatMutation()
  const { startStreaming } = useStreamlitStyleStreaming()
  
  // Computed state to determine if system is currently processing
  const isProcessing = useMemo(() => {
    return isSeparateApisProcessing || 
           isStreamingThinking || 
           isStreamingAnswer ||
           chatMutation.isLoading || 
           enhancedChatMutation.isLoading || 
           thinkingMutation.isLoading ||
           streamlitChatMutation.isLoading
  }, [
    isSeparateApisProcessing,
    isStreamingThinking,
    isStreamingAnswer,
    chatMutation.isLoading,
    enhancedChatMutation.isLoading,
    thinkingMutation.isLoading,
    streamlitChatMutation.isLoading
  ])
  
  // Enhanced model options with no-thinking variants (matching FastAPI implementation)
  const modelsData = {
    data: [
      { value: AmaModelProvider.GEMINI25PRO, label: 'Gemini 2.5 Pro' },
      { value: AmaModelProvider.GEMINI25FLASH, label: 'Gemini 2.5 Flash' },
      { value: AmaModelProvider.GEMINI25FLASHLITE, label: 'Gemini 2.5 Flash Lite' },
      // { value: 'gemini-2.5-flash-no-thinking', label: 'Gemini 2.5 Flash (No Thinking)' },
      // { value: 'gemini-2.5-flash-lite-no-thinking', label: 'Gemini 2.5 Flash Lite' },
      // { value: AmaModelProvider.GPT5, label: 'GPT-5' },
      // { value: AmaModelProvider.GPT5MINI, label: 'GPT-5 Mini' },
      // { value: AmaModelProvider.GPT5NANO, label: 'GPT-5 Nano' }
    ]
  }
  
  // Answer style options (matching FastAPI implementation)
  const answerStyleOptions = [
    { value: 'CMRS Guidelines', label: 'CMRS Guidelines' },
    { value: 'Standard', label: 'Standard' }
  ]
  
  // Worker options (matching Streamlit app.py implementation)  
  const workerOptions = [
    { value: 'Dynamic', label: 'Dynamic' },
    { value: 'Standard', label: 'Standard (1x)' },
    { value: 'Default x10', label: 'Default (10x)' },
    { value: 'Max 20x', label: 'Max 20x' },
    { value: 'Max 40x', label: 'Max 40x' },
    { value: 'Max 80x', label: 'Max 80x' },
    { value: 'Max 100x', label: 'Max 100x' },
    { value: 'Max 200x', label: 'Max 200x' },
    { value: 'Max 400x', label: 'Max 400x' }
  ]
  const modelsLoading = false
  
  // Removed datasetsQuery since we now use a fixed dataset with brand filtering
  
  // Dataset filters query - fetch filter options for selected dataset
  const { data: datasetFilters, isLoading: filtersLoading } = useDatasetFiltersQuery(selectedDataset, {
    staleTime: 15 * 60 * 1000, // 15 minutes - filter options don't change frequently
    cacheTime: 60 * 60 * 1000, // 1 hour - keep filter options cached longer
    refetchOnWindowFocus: false, // Don't refetch when returning to tab
    refetchOnMount: false, // Don't refetch on component mount
    retry: 1, // Minimal retries for filter loading
  })
  
  // Monitor filters loading state
  React.useEffect(() => {
    console.log('🔄 Filters loading state changed:', { filtersLoading, hasData: !!datasetFilters })
  }, [filtersLoading, datasetFilters])
  
  // Debug: Monitor persistent filter changes
  React.useEffect(() => {
    console.log('💾 Persistent filters changed:', persistentFilters)
  }, [persistentFilters])
  
  // Monitor when brands are actually set and ready for UI
  React.useEffect(() => {
    console.log('🏷️ Brand state changed:', { 
      selectedBrands, 
      brandsInitialized,
      hasDatasetFilters: !!datasetFilters?.brands
    })
  }, [selectedBrands, brandsInitialized, datasetFilters])
  
  // Debug useStreamingThinking state changes
  React.useEffect(() => {
    console.log('useStreamingThinking state changed to:', useStreamingThinking)
  }, [useStreamingThinking])


  // Reset filters when dataset changes or when new filter options are loaded
  React.useEffect(() => {
    console.log('useEffect triggered - datasetFilters:', !!datasetFilters, 'filtersLoading:', filtersLoading)
    
    if (datasetFilters && !filtersLoading && !filtersInitialized) {
      console.log('✅ Filters API completed successfully. Setting brand defaults...', datasetFilters)
      
      // Check if dataset changed or if this is the first load (not yet initialized)
      const isNewDataset = previousDatasetRef.current !== selectedDataset
      const isFirstLoad = !filtersInitialized
      
      if (isNewDataset || isFirstLoad) {
        console.log('Updating filters - isNewDataset:', isNewDataset, 'isFirstLoad:', isFirstLoad)
        
        // Update categories - preserve existing selections if they exist in new dataset
        if (datasetFilters.categories) {
          if (isFirstLoad) {
            // First load: select all categories by default
            console.log('🎯 Setting all categories for first load:', datasetFilters.categories)
            setPersistentFilters(prev => ({ ...prev, selectedCategories: datasetFilters.categories }))
          } else {
            // Dataset change: preserve valid selections
            const validCategories = (selectedCategories || []).filter(cat => 
              datasetFilters.categories.includes(cat)
            )
            // If no valid categories remain, select all available
            const newCategories = validCategories.length > 0 ? validCategories : datasetFilters.categories
            console.log('🔄 Updating categories for dataset change:', newCategories)
            setPersistentFilters(prev => ({ ...prev, selectedCategories: newCategories }))
          }
        }
        
        // Update products - preserve existing selections if they exist in new dataset
        if (datasetFilters.products) {
          if (isFirstLoad) {
            // First load: select all products by default
            console.log('🎯 Setting all products for first load:', datasetFilters.products)
            setPersistentFilters(prev => ({ ...prev, selectedProducts: datasetFilters.products }))
          } else {
            // Dataset change: preserve valid selections
            const validProducts = (selectedProducts || []).filter(prod => 
              datasetFilters.products.includes(prod)
            )
            // If no valid products remain, select all available
            const newProducts = validProducts.length > 0 ? validProducts : datasetFilters.products
            console.log('🔄 Updating products for dataset change:', newProducts)
            setPersistentFilters(prev => ({ ...prev, selectedProducts: newProducts }))
          }
        }
        
        // Update brands - preserve existing selections if they exist in new dataset
        if (datasetFilters.brands) {
          console.log('📋 Available brands from API:', datasetFilters.brands)
          let newBrands: string[]
          if (isFirstLoad) {
            // First load: default to BOC brand if available, otherwise first brand
            const defaultBrand = datasetFilters.brands.find(brand => brand === 'BOC or Bank of China') || 
                                datasetFilters.brands.find(brand => brand === 'BOC') || 
                                datasetFilters.brands[0]
            newBrands = defaultBrand ? [defaultBrand] : datasetFilters.brands
            console.log('🎯 Setting default brand for first load:', newBrands)
          } else {
            // Dataset change: preserve valid selections
            const validBrands = (selectedBrands || []).filter(brand => 
              datasetFilters.brands.includes(brand)
            )
            // If no valid brands remain, default to BOC or first available brand
            if (validBrands.length === 0) {
              const defaultBrand = datasetFilters.brands.find(brand => brand === 'BOC or Bank of China') || 
                                  datasetFilters.brands.find(brand => brand === 'BOC') || 
                                  datasetFilters.brands[0]
              newBrands = defaultBrand ? [defaultBrand] : datasetFilters.brands
              console.log('🔄 Setting default brand for dataset change:', newBrands)
            } else {
              newBrands = validBrands
              console.log('✨ Preserving valid brands:', newBrands)
            }
          }
          
          // Update persistent filters directly
          setPersistentFilters(prev => ({ ...prev, selectedBrands: newBrands }))
        }
        
        // Set the initialized flag after brands are set
        console.log('🚀 Brands updated, setting initialized flag...')
        setBrandsInitialized(true)
        console.log('✅ Brands initialized flag set to true')
        
        // Update the previous dataset reference
        previousDatasetRef.current = selectedDataset
        
        // Mark filters as initialized to prevent multiple runs
        setFiltersInitialized(true)
      }
    }
  }, [datasetFilters, filtersLoading, selectedDataset, selectedCategories?.length, selectedProducts?.length, selectedBrands?.length, filtersInitialized])
  
  // Chart data query - only fetch when no messages
  const shouldFetchCharts = messages.length === 0
  const chartFilters = useMemo(() => {
    const filters: any = {
      timeRange,
      sentiments: selectedSentiments || [],
    }
    
    // Only include categories if they are available in the dataset AND some are selected
    if (datasetFilters?.categories && datasetFilters.categories.length > 0 && selectedCategories && selectedCategories.length > 0) {
      filters.categories = selectedCategories
    }
    
    // Only include products if they are available in the dataset AND some are selected
    if (datasetFilters?.products && datasetFilters.products.length > 0 && selectedProducts && selectedProducts.length > 0) {
      filters.products = selectedProducts
    }
    
    // Only include brands if they are available in the dataset AND some are selected
    if (datasetFilters?.brands && datasetFilters.brands.length > 0 && selectedBrands && selectedBrands.length > 0) {
      filters.brands = selectedBrands
    }
    
    console.log('📊 Chart filters constructed:', {
      filters,
      selectedBrands: selectedBrands,
      selectedCategories: selectedCategories?.length,
      selectedProducts: selectedProducts?.length,
      brandsAvailable: datasetFilters?.brands?.length,
      categoriesAvailable: datasetFilters?.categories?.length,
      productsAvailable: datasetFilters?.products?.length
    })
    
    return filters
  }, [timeRange, selectedSentiments, selectedCategories, selectedProducts, selectedBrands, datasetFilters])
  
  // Check if all filters are properly initialized
  const allFiltersReady = useMemo(() => {
    if (filtersLoading || !datasetFilters || !filtersInitialized || !brandsInitialized) {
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
    
    console.log('🔍 Filter readiness check:', {
      categoriesReady,
      productsReady, 
      brandsReady,
      selectedCategories: selectedCategories?.length,
      selectedProducts: selectedProducts?.length,
      selectedBrands: selectedBrands?.length
    })
    
    return categoriesReady && productsReady && brandsReady
  }, [filtersLoading, datasetFilters, filtersInitialized, brandsInitialized, selectedCategories, selectedProducts, selectedBrands])

  const { data: chartsData, isLoading: chartsLoading, error: chartsError } = useDatasetChartsQuery(chartFilters, {
    enabled: shouldFetchCharts && allFiltersReady,
    staleTime: 10 * 60 * 1000, // 10 minutes - prevent refetching on tab switch
    cacheTime: 30 * 60 * 1000, // 30 minutes - keep chart data in cache longer
    refetchOnWindowFocus: false, // Don't refetch when returning to tab
    refetchOnMount: false, // Don't refetch on component mount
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
      console.log('Starting real thinking stream with request:', request)
      
      let aborted = false
      let reader: ReadableStreamDefaultReader<Uint8Array> | null = null
      
      const startStream = async () => {
        try {
          console.log('Making SSE streaming API request via NestJS backend: http://localhost:3001/ama/thinking/stream')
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
                  console.log('Stream completed or aborted')
                  break
                }
                
                const text = decoder.decode(value, { stream: true })
                console.log('Raw SSE chunk received:', text)
                const lines = text.split('\n')
                
                for (const line of lines) {
                  if (line.trim()) {
                    console.log('Processing line:', line)
                  }
                  
                  if (line.startsWith('data: ')) {
                    try {
                      const jsonStr = line.substring(6)
                      console.log('Parsing JSON:', jsonStr)
                      const data = JSON.parse(jsonStr)
                      console.log('Received SSE event:', data)
                      
                      switch (data.type) {
                        case 'thinking_title':
                          console.log('SSE: Thinking title event:', data.content)
                          callbacks.onThinkingTitle?.(data.content)
                          break
                        case 'complete':
                          console.log('SSE: Complete event received, calling onComplete callback')
                          callbacks.onComplete?.(data)
                          return
                        case 'error':
                          console.log('SSE: Error event received:', data.content)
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
          console.log('Stream processing completed, triggering fallback complete event')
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
        console.log('Thinking stream cleanup called')
      }
    }
    return { startStreaming }
  }
  
  const { startStreaming: startThinkingStream } = createStreamingThinking()

  // Process thinking title queue with delays
  const processThinkingTitleQueue = useCallback(async (titles: string[]) => {
    if (isProcessingTitleQueue || titles.length === 0) return
    
    setIsProcessingTitleQueue(true)
    
    for (const title of titles) {
      setCurrentThinkingTitle(title)
      // Wait 1.5 seconds before showing the next title
      await new Promise(resolve => setTimeout(resolve, 1500))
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
  const sentimentOptions = useMemo(() => [
    { label: 'Positive', value: 'positive' },
    { label: 'Neutral', value: 'neutral' },
    { label: 'Negative', value: 'negative' },
  ], [])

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
    if (datasetFilters?.brands) {
      return datasetFilters.brands.map(brand => ({ 
        label: brand, 
        value: brand 
      }))
    }
    // Fallback to empty array if no brands available
    return []
  }, [datasetFilters?.brands])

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
    
    return {
      isValid: errors.length === 0,
      message: errors.join(', ')
    }
  }, [selectedBrands, selectedSentiments, selectedCategories, selectedProducts, datasetFilters])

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

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      createdAt: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    const currentInput = input
    setInput('')
    
    // Auto-scroll to bottom after submitting question
    scrollToBottom()

    try {
      // Convert messages back to AMA format for the API
      const amaHistory: AmaMessage[] = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))

      // Include filter values in context - only include filters that have available options
      const filters: any = {
        dataset: selectedDataset,
        responseFormat: selectedResponseFormat,
        timeRange,
        sentiments: selectedSentiments,
      }
      
      // Only include categories if they are available in the dataset AND some are selected
      if (datasetFilters?.categories && datasetFilters.categories.length > 0 && selectedCategories.length > 0) {
        filters.categories = selectedCategories
      }
      
      // Only include products if they are available in the dataset AND some are selected
      if (datasetFilters?.products && datasetFilters.products.length > 0 && selectedProducts.length > 0) {
        filters.products = selectedProducts
      }
      
      // Only include brands if they are available in the dataset AND some are selected
      if (datasetFilters?.brands && datasetFilters.brands.length > 0 && selectedBrands.length > 0) {
        filters.brands = selectedBrands
      }

      const filterContext = {
        ...context,
        filters
      }

      // Check if we should use Streamlit-style API
      if (useStreamlitStyleAPI) {
        console.log('🆕 Using Streamlit-style API (single call with progress tracking)')
        setIsSeparateApisProcessing(true)
        setIsRealTimeThinkingOpen(true)
        setStreamingThinkingContent('Starting analysis...')
        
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
              answerStyle: selectedAnswerStyle,
              maxWorkersKey: selectedWorkerOption
            },
            includeThinking: true,
            answerStyle: selectedAnswerStyle,
            maxWorkersKey: selectedWorkerOption
          }

          // Use streaming version with progress callbacks
          const cleanup = startStreaming(streamlitRequest, {
            onThinkingStart: (message) => {
              console.log('🧠 Streamlit-style thinking started')
              setStreamingThinkingContent(message || 'Starting analysis...')
            },
            onThinkingUpdate: (message) => {
              console.log('💭 Thinking update:', message)
              
              // Check for API errors in thinking updates too
              if (isAPIOverloadError(message)) {
                setStreamingThinkingContent("Working through some technical challenges... please standby! 🔧")
              } else {
                setStreamingThinkingContent(message)
              }
            },
            onSegmentProgress: (progress, total, message) => {
              console.log(`📊 Progress: ${progress}/${total} - ${message}`)
              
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
              console.log('🧠 Thinking phase completed')
              setStreamingThinkingContent('Analysis completed, generating final answer...')
            },
            onAnalysisComplete: (message) => {
              console.log('✅ Analysis complete:', message)
              setStreamingThinkingContent(message || 'Analysis complete, generating answer...')
            },
            onAnswerStart: (message) => {
              console.log('💬 Answer generation started:', message)
              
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
              }
              
              setMessages(prev => [...prev, streamingMessage])
            },
            onAnswerChunk: (content) => {
              console.log('📝 Answer chunk received:', content.substring(0, 50) + '...')
              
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
                      console.log('📝 Updating streaming message content:', newContent.substring(0, 100) + '...')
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
              console.log('✅ Streamlit-style API completed! Response:', data)
              
              // Finalize streaming
              setIsStreamingAnswer(false)
              
              // Process related data from backend response (EXACT COPY of original logic)
              let streamingTableData = []
              
              if (data.segmentAnalysis && data.segmentAnalysis.length > 0) {
                console.log('🚨 NEW CODE EXECUTING - Processing segmentAnalysis in chat-interface:', data.segmentAnalysis.length, 'segments');
                
                // SIMPLE APPROACH: Parse each segment as JSON directly
                const allParsedItems = [];
                
                for (let i = 0; i < data.segmentAnalysis.length; i++) {
                  const segment = data.segmentAnalysis[i];
                  console.log(`📊 Processing segment ${i}:`, typeof segment);
                  console.log(`📊 Segment ${i} (first 200 chars):`, segment.substring(0, 200));
                  
                  try {
                    const parsedArray = JSON.parse(segment);
                    console.log(`📊 Parsed segment ${i}:`, parsedArray);
                    
                    if (Array.isArray(parsedArray)) {
                      parsedArray.forEach(item => {
                        console.log(`📊 Item from segment ${i}:`, item);
                        allParsedItems.push(item);
                      });
                    }
                  } catch (parseError) {
                    console.error(`📊 Parse error for segment ${i}:`, parseError);
                  }
                }
                
                console.log(`📊 Total parsed items: ${allParsedItems.length}`);
                
                // Convert to final table format
                streamingTableData = allParsedItems.map((item, index) => {
                  console.log(`📊 Converting item ${index}:`, item);
                  console.log(`📊 Item ${index} type:`, Array.isArray(item) ? 'array' : typeof item);
                  
                  // The item might be a string that needs additional parsing, or an array
                  let actualItem = item;
                  
                  // If it's a string, try to parse it as JSON first
                  if (typeof item === 'string') {
                    try {
                      const parsed = JSON.parse(item);
                      console.log(`📊 Item ${index} parsed from string:`, parsed);
                      if (Array.isArray(parsed) && parsed.length > 0) {
                        actualItem = parsed[0];
                      } else {
                        actualItem = parsed;
                      }
                    } catch (e) {
                      console.log(`📊 Item ${index} string parse failed:`, e);
                      actualItem = item;
                    }
                  } else if (Array.isArray(item) && item.length > 0) {
                    console.log(`📊 Item ${index} is array, using first element:`, item[0]);
                    actualItem = item[0];
                  }
                  
                  console.log(`📊 Actual item ${index}:`, actualItem);
                  console.log(`📊 Has answer:`, !!actualItem?.answer);
                  console.log(`📊 Has UIDs:`, !!actualItem?.UIDs);
                  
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
                    
                    console.log(`📊 Converted result ${index}:`, result);
                    return result;
                  }
                  
                  console.log(`📊 Item ${index} invalid - no answer or UIDs`);
                  return null;
                }).filter(item => item !== null);
                
                console.log(`📊 Final table data: ${streamingTableData.length} items`);
              }
              
              // Finalize the streaming message with related data
              setMessages(prevMessages => {
                return prevMessages.map(msg => {
                  // Find the streaming message and finalize it
                  if (msg.isStreaming === true && msg.role === 'assistant') {
                    console.log('🏁 Finalizing streaming message with related data')
                    console.log('🔍 Table data length:', streamingTableData.length)
                    console.log('🔍 Table data:', streamingTableData)
                    
                    const finalizedMessage = { 
                      ...msg, 
                      isStreaming: false,
                      parts: [{
                        type: 'text',
                        text: msg.content
                      }],
                      // Add related data properties that AmaMessageComponent expects
                      relatedData: streamingTableData.length > 0 ? streamingTableData : null,
                      messageType: streamingTableData.length > 0 ? 'final_answer_with_related_data' : 'final_answer'
                    } as Message & { relatedData?: any; messageType?: string }
                    
                    console.log('🔍 Finalized message:', finalizedMessage)
                    return finalizedMessage
                  }
                  return msg
                })
              })
              
              // Clean up streaming state
              setStreamingAnswerContent('')
              setStreamingMessageId(null)
              setIsSeparateApisProcessing(false)
              setIsRealTimeThinkingOpen(false)
              setStreamingThinkingContent('')
              
              // Auto-scroll to bottom when answer is complete
              scrollToBottom()
              
              // Check for API errors and update streaming message if needed
              const hasApiErrors = data.segmentAnalysis && data.segmentAnalysis.some((segment: string) => {
                return segment.includes('ERROR:') && (
                  segment.includes('429 RESOURCE_EXHAUSTED') ||
                  segment.includes('503 UNAVAILABLE') ||
                  segment.includes('The model is overloaded') ||
                  segment.includes('The service is currently unavailable')
                )
              })
              
              if (hasApiErrors) {
                const errorCount = data.segmentAnalysis.filter((segment: string) => 
                  segment.includes('ERROR:')
                ).length
                const totalChunks = data.chunks || data.segmentAnalysis.length
                
                const errorSuffix = `\n\n---\n\n⚠️ **Note**: ${errorCount} out of ${totalChunks} data segments couldn't be processed due to API rate limits. Try reducing processing speed or refining filters for better results.`
                
                // Update the streaming message with error information
                setMessages(prevMessages => {
                  return prevMessages.map(msg => {
                    if (msg.isStreaming === false && msg.role === 'assistant') {
                      return { ...msg, content: msg.content + errorSuffix }
                    }
                    return msg
                  })
                })
              }
              
              // IMPORTANT: Return early to prevent old message creation logic from running
              console.log('🔄 Streaming completed successfully - skipping old message creation logic')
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
                console.log('🚨 NEW CODE EXECUTING - Processing segmentAnalysis in chat-interface:', data.segmentAnalysis.length, 'segments');
                
                // SIMPLE APPROACH: Parse each segment as JSON directly
                const allParsedItems = [];
                
                for (let i = 0; i < data.segmentAnalysis.length; i++) {
                  const segment = data.segmentAnalysis[i];
                  console.log(`📊 Processing segment ${i}:`, typeof segment);
                  console.log(`📊 Segment ${i} (first 200 chars):`, segment.substring(0, 200));
                  
                  try {
                    const parsedArray = JSON.parse(segment);
                    console.log(`📊 Parsed segment ${i}:`, parsedArray);
                    
                    if (Array.isArray(parsedArray)) {
                      parsedArray.forEach(item => {
                        console.log(`📊 Item from segment ${i}:`, item);
                        allParsedItems.push(item);
                      });
                    }
                  } catch (parseError) {
                    console.error(`📊 Parse error for segment ${i}:`, parseError);
                  }
                }
                
                console.log(`📊 Total parsed items: ${allParsedItems.length}`);
                
                // Convert to final table format
                finalTableData = allParsedItems.map((item, index) => {
                  console.log(`📊 Converting item ${index}:`, item);
                  console.log(`📊 Item ${index} type:`, Array.isArray(item) ? 'array' : typeof item);
                  
                  // The item might be a string that needs additional parsing, or an array
                  let actualItem = item;
                  
                  // If it's a string, try to parse it as JSON first
                  if (typeof item === 'string') {
                    try {
                      const parsed = JSON.parse(item);
                      console.log(`📊 Item ${index} parsed from string:`, parsed);
                      if (Array.isArray(parsed) && parsed.length > 0) {
                        actualItem = parsed[0];
                      } else {
                        actualItem = parsed;
                      }
                    } catch (e) {
                      console.log(`📊 Item ${index} string parse failed:`, e);
                      actualItem = item;
                    }
                  } else if (Array.isArray(item) && item.length > 0) {
                    console.log(`📊 Item ${index} is array, using first element:`, item[0]);
                    actualItem = item[0];
                  }
                  
                  console.log(`📊 Actual item ${index}:`, actualItem);
                  console.log(`📊 Has answer:`, !!actualItem?.answer);
                  console.log(`📊 Has UIDs:`, !!actualItem?.UIDs);
                  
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
                    
                    console.log(`📊 Converted result ${index}:`, result);
                    return result;
                  }
                  
                  console.log(`📊 Item ${index} invalid - no answer or UIDs`);
                  return null;
                }).filter(item => item !== null);
                
                console.log(`📊 Final table data: ${finalTableData.length} items`);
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
                  content: `I encountered an error while processing your request: ${error.message || error}. Please try again.`,
                  createdAt: new Date(),
                }
                setMessages(prev => [...prev, errorMessage])
              }, 2000)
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
            content: 'I encountered an error while processing your request. Please try again.',
            createdAt: new Date(),
          }
          setMessages(prev => [...prev, errorMessage])
        }
        return // Early return for Streamlit-style API
      }

      // Use separate APIs approach: Thinking API + Chat API (always enabled for now)
      console.log('Starting streaming thinking flow')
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
          
          // Start thinking stream first and wait for completion
          console.log('🚀 Starting thinking stream first')
          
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
                  console.log('Callback: onThinkingTitle called with:', title)
                  // Add title to queue for delayed display
                  setPendingThinkingTitles(prev => [...prev, title])
                },
                onComplete: (data) => {
                  console.log('Callback: onComplete called with:', data)
                  setCurrentThinkingTitle('Finished thinking...')
                  setIsStreamingThinking(false)
                  resolve(data) // Resolve the promise when streaming completes
                },
                onError: (error: string) => {
                  console.log('Callback: onError called with:', error)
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
            console.log('🔄 Thinking stream completed, now making enhanced chat API call to: api/chat-enhanced')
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
            console.log('🔄 Thinking stream completed, now making regular chat API call to: chat-streamlit-compatible')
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
          console.log('✅ Chat API completed! Response:', chatResponse)
          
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
            console.log('🔍 Processing enhanced message with related data:', { messageType, chatData, rawJsonData })
            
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
            content: 'I encountered an error while processing your request. Please try again.',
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
  }, [input, chatMutation, messages, chatSettings, context, selectedDataset, selectedResponseFormat, timeRange, selectedSentiments, selectedCategories, selectedProducts])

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

  const clearChat = useCallback(() => {
    setMessages([])
  }, [])

  const stop = useCallback(() => {
    // Stop ongoing chat mutations
    chatMutation.reset()
    enhancedChatMutation.reset()
    thinkingMutation.reset()
    streamlitChatMutation.reset()
    
    // Stop streaming operations
    stopStreaming()
    
    // Clear processing states
    setIsSeparateApisProcessing(false)
    setIsStreamingThinking(false)
    setCurrentThinkingTitle('')
    setStreamingThinkingContent('')
  }, [chatMutation, enhancedChatMutation, thinkingMutation, streamlitChatMutation, stopStreaming])

  // Helper function to format main response content with proper line breaks and formatting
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
  const UserMessageComponent = useCallback(({ message }: { message: Message }) => {
    return (
      <div className="flex justify-end mb-8">
        <div className="max-w-4xl w-full">
          <div className="flex items-start justify-end gap-4">
            <div className="flex-1 max-w-3xl">
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl px-6 py-5 border border-gray-200 dark:border-gray-700/50 shadow-sm">
                {/* <div className="flex items-center gap-3 mb-4">
                  <div className="w-1.5 h-1.5 bg-gray-600 dark:bg-gray-400 rounded-full"></div>
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    Query
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    {message.createdAt.toLocaleTimeString()}
                  </span>
                </div> */}
                <div className="text-gray-900 dark:text-gray-100 leading-relaxed font-medium text-base">
                  {message.content}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }, [])

  // Custom assistant message component with professional styling
  const AssistantMessageComponent = useCallback(({ message, thinkingContent, feedbackDetails, overallAnalysis, tableData, mainContent, insights, isLatest }: {
    message: Message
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
    
    // Check if this message is currently streaming
    const isStreaming = message.isStreaming === true
    
    // Automatically show related data when streaming completes and data is available
    useEffect(() => {
      if (!isStreaming && tableData && tableData.length > 0) {
        setShowRelatedData(true)
      }
    }, [isStreaming, tableData])
    return (
      <div className="flex justify-start mb-8">
        <div className="max-w-4xl w-full">
          <div className="flex items-start gap-4">
            <div className="flex-1 max-w-3xl space-y-4">
              <div className="bg-white dark:bg-gray-900/80 rounded-xl px-6 py-5 border border-gray-200 dark:border-gray-700/50 shadow-sm">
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
                          {formatMainContent(mainContent.replace(/::/g, ':'))}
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
                      {formatMainContent(mainContent.replace(/::/g, ':'))}
                    </div>
                  )}
                </div>
                
                {/* Additional Data Sections - Hide during streaming */}
                {!isStreaming && showRelatedData && (insights && insights.length > 0 || feedbackDetails.length > 0 || overallAnalysis.length > 0 || tableData) && (
                  <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700/50 space-y-4">
                    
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
                                      {formatMainContent(insight)}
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
                            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                              <div className="space-y-3">
                                {feedbackDetails.map((detail, index) => (
                                  <div key={index} className="flex items-start gap-3">
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-500 flex-shrink-0 mt-2" />
                                    <div className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                                      {formatMainContent(detail)}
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
                                      {formatMainContent(analysis)}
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
                    {tableData && (
                      <Collapsible defaultOpen={false}>
                        <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 transition-colors py-2 group">
                          <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]:rotate-90" />
                          <span>Related data ({Array.isArray(tableData) ? tableData.length : 1} rows)</span>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="mt-3">
                            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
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
  }, [formatMainContent])

  // State for thinking sections has been moved to the top of the component


  // Main message component selector
  const AmaMessageComponent = useCallback(({ message, isLatest }: { message: Message, isLatest?: boolean }) => {
    if (message.role === 'user') {
      return <UserMessageComponent message={message} />
    }

    // Check if this is a GPT-5 Nano response that should use SmartChatMessage
    const extendedMessage = message as Message & { originalResponse?: any; thinking?: string; messageType?: string; relatedData?: any }
    
    if (extendedMessage.originalResponse && chatSettings.model === 'gpt-5-nano') {
      console.log('🧠 Using SmartChatMessage for GPT-5 Nano response:', extendedMessage.originalResponse)
      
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
    const { mainContent, thinkingContent, feedbackDetails, overallAnalysis, tableData, insights } = parseStructuredContent(message.content)
    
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
  }, [parseStructuredContent, extractTableData, chatSettings.model])

  return (
    <div className="relative flex h-full overflow-hidden">
      {/* Left Sidebar - Always Visible Filters */}
      <div className="w-80 bg-background border-r border-border flex flex-col h-full">
        {/* Sidebar Header - Sticky */}
        <div className="sticky top-0 z-10 bg-background flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-foreground">Filters</h2>
            {filtersLoading && (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin"></div>
                <span className="text-xs text-muted-foreground">Loading...</span>
              </div>
            )}
          </div>
        </div>
        
        {/* Sidebar Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-6">
            {/* Model Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">AI Model</label>
              <CustomSelect
                value={chatSettings.model}
                onValueChange={(value) => setChatSettings(prev => ({ ...prev, model: value as AmaModelProvider }))}
                options={modelsData.data}
                placeholder="Select AI model"
                disabled={modelsLoading || chatMutation.isPending || enhancedChatMutation.isPending}
              />
            </div>

            {/* Dataset is now fixed to "2025-05-07 Data", brands are the primary filter */}

            {/* Answer Style Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Answer Style</label>
              <CustomSelect
                value={selectedAnswerStyle}
                onValueChange={setSelectedAnswerStyle}
                options={answerStyleOptions}
                placeholder="Select answer style"
                disabled={chatMutation.isPending || enhancedChatMutation.isPending}
              />
            </div>

            {/* Worker Options Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Processing Speed</label>
              <CustomSelect
                value={selectedWorkerOption}
                onValueChange={setSelectedWorkerOption}
                options={workerOptions}
                placeholder="Select processing speed"
                disabled={chatMutation.isPending || enhancedChatMutation.isPending}
              />
            </div>

            {/* Streamlit-Style API Toggle */}
            {/* <div className="flex flex-col space-y-2 w-full pt-4 border-t border-border">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Use Streamlit-Style API</label>
                <button
                  onClick={() => {
                    const newValue = !useStreamlitStyleAPI
                    console.log('Streamlit API Toggle clicked! Old value:', useStreamlitStyleAPI, 'New value:', newValue)
                    setUseStreamlitStyleAPI(newValue)
                    
                    // Clear processing states when toggling
                    setStreamingThinkingContent('')
                    setIsRealTimeThinkingOpen(false)
                    setIsSeparateApisProcessing(false)
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    useStreamlitStyleAPI ? 'bg-green-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                  disabled={chatMutation.isPending || enhancedChatMutation.isPending || streamlitChatMutation.isPending}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      useStreamlitStyleAPI ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Single API call with Streamlit-style progress tracking and data processing 
              </p>
            </div> */}

            {/* Response Format Selection */}
            {/* <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Response Format</label>
              <Select
                value={selectedResponseFormat}
                onValueChange={(value) => setSelectedResponseFormat(value as AmaResponseFormat)}
                disabled={chatMutation.isPending || enhancedChatMutation.isPending}
              >
                <SelectTrigger className="w-full h-9">
                  <SelectValue placeholder="Select response format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AmaResponseFormat.JSON}>
                    <span className="text-sm">JSON (Structured)</span>
                  </SelectItem>
                  <SelectItem value={AmaResponseFormat.TEXT}>
                    <span className="text-sm">Text (Natural)</span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div> */}

            {/* Time Range Filter */}
            {/* <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Time Range</label>
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-full h-9">
                  <SelectValue placeholder="Select time range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30-days">Last available 30 days</SelectItem>
                  <SelectItem value="60-days">Last available 60 days</SelectItem>
                  <SelectItem value="90-days">Last available 90 days</SelectItem>
                  <SelectItem value="all-time">All time</SelectItem>
                </SelectContent>
              </Select>
            </div> */}
            
            {/* Brand Filter - Primary filter, shown first */}
            {filtersLoading ? (
              <div className="flex flex-col space-y-2 w-full">
                <label className="text-sm font-medium text-foreground">
                  Datasets (Primary Filter) <span className="text-red-500">*</span>
                </label>
                <div className="w-full h-10 bg-muted rounded-md animate-pulse flex items-center px-3">
                  <span className="text-sm text-muted-foreground">{'Loading dataset(s)...'}</span>
                </div>
              </div>
            ) : datasetFilters?.brands && datasetFilters.brands.length > 0 && (
              <div className="flex flex-col space-y-2 w-full">
                <label className="text-sm font-medium text-foreground">
                  Datasets (Primary Filter) <span className="text-red-500">*</span>
                </label>
                {brandsInitialized ? (
                  <>
                    {console.log('🎨 Rendering MultiSelect with:', { selectedBrands, brandOptionsCount: brandOptions.length, brandsInitialized })}
                    <MultiSelect
                      key={`brands-${Array.isArray(selectedBrands) ? selectedBrands.join(',') : 'empty'}-${brandsInitialized}`}
                      options={brandOptions}
                      onValueChange={setSelectedBrands}
                      defaultValue={selectedBrands}
                      placeholder="Select brands (required)"
                      maxCount={4}
                      disabled={isProcessing}
                      className={`w-full ${(!selectedBrands || selectedBrands.length === 0) ? 'border-red-500 ring-1 ring-red-500' : ''} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                    {(!selectedBrands || selectedBrands.length === 0) && (
                      <p className="text-xs text-red-500">At least 1 dataset must be selected</p>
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
                  options={sentimentOptions}
                  onValueChange={setSelectedSentiments}
                  defaultValue={selectedSentiments}
                  placeholder="Select sentiments (required)"
                  maxCount={3}
                  disabled={isProcessing}
                  className={`w-full block ${(!selectedSentiments || selectedSentiments.length === 0) ? 'border-red-500 ring-1 ring-red-500' : ''} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
                {(!selectedSentiments || selectedSentiments.length === 0) && (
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
            ) : datasetFilters?.categories && datasetFilters.categories.length > 0 && (
              <div className="flex flex-col space-y-2 w-full">
                <label className="text-sm font-medium text-foreground">
                  Category <span className="text-red-500">*</span>
                </label>
                <MultiSelect
                  key={`categories-${filtersLoading}-${Array.isArray(selectedCategories) ? selectedCategories.join(',') : 'empty'}-${filtersInitialized}`}
                  options={categoryOptions}
                  onValueChange={setSelectedCategories}
                  defaultValue={selectedCategories}
                  placeholder="Select categories (required)"
                  maxCount={4}
                  disabled={isProcessing}
                  className={`w-full ${(!selectedCategories || selectedCategories.length === 0) ? 'border-red-500 ring-1 ring-red-500' : ''} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
                {(!selectedCategories || selectedCategories.length === 0) && (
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
            ) : datasetFilters?.products && datasetFilters.products.length > 0 && (
              <div className="flex flex-col space-y-2 w-full">
                <label className="text-sm font-medium text-foreground">
                  Products <span className="text-red-500">*</span>
                </label>
                <MultiSelect
                  key={`products-${filtersLoading}-${Array.isArray(selectedProducts) ? selectedProducts.join(',') : 'empty'}-${filtersInitialized}`}
                  options={productOptions}
                  onValueChange={setSelectedProducts}
                  defaultValue={selectedProducts}
                  placeholder="Select products (required)"
                  maxCount={4}
                  disabled={isProcessing}
                  className={`w-full ${(!selectedProducts || selectedProducts.length === 0) ? 'border-red-500 ring-1 ring-red-500' : ''} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
                {(!selectedProducts || selectedProducts.length === 0) && (
                  <p className="text-xs text-red-500">At least 1 product must be selected</p>
                )}
              </div>
            )}
            

            {/* Real-time Thinking Toggle */}
            {/* <div className="flex flex-col space-y-2 w-full pt-4 border-t border-border">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Real-time Thinking</label>
                <button
                  onClick={() => {
                    const newValue = !useStreamingThinking
                    console.log('Toggle clicked! Old value:', useStreamingThinking, 'New value:', newValue)
                    setUseStreamingThinking(newValue)
                    
                    // Clear only real-time thinking states when disabling
                    if (!newValue) {
                      setStreamingThinkingContent('')
                      setIsRealTimeThinkingOpen(false)
                      setIsSeparateApisProcessing(false)
                      // Don't clear capturedThinkingRef as it's used for final message
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    useStreamingThinking ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      useStreamingThinking ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Show AI's thinking process updates in real-time during analysis
              </p>
            </div> */}
          </div>
        </div>
        
        {/* Sidebar Footer */}
        {/* <div className="p-4 border-t border-border bg-muted/30">
          {filtersLoading ? (
            <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 rounded text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 border-2 border-blue-300 dark:border-blue-600 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin"></div>
                <span className="text-blue-700 dark:text-blue-300 font-medium">Loading Filters</span>
              </div>
              <p className="text-blue-600 dark:text-blue-400 mt-1 text-xs">
                Please wait while filter options are loaded from the server...
              </p>
            </div>
          ) : !validationState.isValid && (
            <div className="mb-3 p-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50 rounded text-xs">
              <div className="flex items-center gap-1">
                <div className="text-red-500">⚠️</div>
                <span className="text-red-700 dark:text-red-300 font-medium">Validation Required</span>
              </div>
              <p className="text-red-600 dark:text-red-400 mt-1 text-xs">
                Complete required filters to ask questions
              </p>
            </div>
          )}
          
          <div className="flex items-center justify-between gap-3">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => {
                // Manually refresh charts data
                window.location.reload()
              }}
              className="text-xs px-2"
            >
              🔄 Refresh
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1"
              onClick={() => {
                // Reset all filters to defaults - this will also clear persistent storage
                const defaultFilters: FilterState = {
                  selectedDataset: '2025-05-07 Data',
                  selectedSentiments: ['positive', 'neutral', 'negative'],
                  selectedCategories: datasetFilters?.categories && datasetFilters.categories.length > 0 
                    ? [datasetFilters.categories[0]] 
                    : [],
                  selectedProducts: datasetFilters?.products && datasetFilters.products.length > 0 
                    ? [datasetFilters.products[0]] 
                    : [],
                  selectedBrands: datasetFilters?.brands && datasetFilters.brands.length > 0 
                    ? [datasetFilters.brands.find(brand => brand === 'DBS') || datasetFilters.brands[0]] 
                    : [],
                  timeRange: 'all-time',
                  selectedAnswerStyle: 'Standard',
                  selectedWorkerOption: 'Default x10'
                }
                
                setPersistentFilters(defaultFilters)
                setSelectedResponseFormat(AmaResponseFormat.JSON)
              }}
            >
              Reset All
            </Button>
          </div>
        </div> */}
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full min-h-0">
        {/* Chat Header */}
        <div className="sticky top-0 z-20 bg-background border-b border-border/40">
          <div className="flex items-center justify-between px-4 py-3 pl-8">
            <div className="flex items-center gap-2">
                <img 
                  src="/images/snap-logo-dark.png" 
                  alt="CMRS Logo" 
                  className="h-9 w-auto object-contain"
                  style={{ imageRendering: 'crisp-edges', imageRendering: '-webkit-optimize-contrast' }}
                />
            </div>
          </div>

          {/* Settings Panel */}
          <Collapsible open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
            <CollapsibleContent className="border-b border-border/40">
              <div className="p-4 bg-muted/30">
                <ChatSettings
                  settings={chatSettings}
                  onSettingsChange={setChatSettings}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* Chat Interface */}
        <div className="flex-1 flex flex-col min-h-0">
        {/* Messages Container */}
        <div ref={messagesContainerRef} className="flex-1 overflow-y-auto">
          {messages.length > 0 ? (
            <ChatMessages messages={messages}>
              <div className="space-y-6 pb-32 pt-8 px-6 max-w-6xl mx-auto">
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
                          <div className="bg-white dark:bg-gray-900/80 rounded-xl px-6 py-5 border border-gray-200 dark:border-gray-700/50 shadow-sm">
                            <div className="flex items-center gap-3">
                              <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin"></div>
                              <div className="flex-1">
                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                  <strong>
                                    {useStreamlitStyleAPI && streamingThinkingContent 
                                      ? streamingThinkingContent 
                                      : currentThinkingTitle || 'thinking...'
                                    }
                                  </strong>
                                </span>
                                {/* Show progress bar if we can extract progress info */}
                                {useStreamlitStyleAPI && streamingThinkingContent && streamingThinkingContent.includes('/') && (
                                  <div className="mt-2">
                                    {(() => {
                                      const progressMatch = streamingThinkingContent.match(/\((\d+)\/(\d+)\)/);
                                      if (progressMatch) {
                                        const current = parseInt(progressMatch[1], 10);
                                        const total = parseInt(progressMatch[2], 10);
                                        const percentage = Math.round((current / total) * 100);
                                        return (
                                          <div className="flex items-center gap-2">
                                            <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                              <div 
                                                className="bg-indigo-600 dark:bg-indigo-400 h-2 rounded-full transition-all duration-300"
                                                style={{ width: `${percentage}%` }}
                                              ></div>
                                            </div>
                                            <span className="text-xs text-gray-500 dark:text-gray-400 min-w-[3rem]">
                                              {percentage}%
                                            </span>
                                          </div>
                                        );
                                      }
                                      return null;
                                    })()}
                                  </div>
                                )}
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
            <div className="flex-1 overflow-y-auto pb-32">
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
        </div>

        {/* Fixed Input Form at bottom of main chat area */}
        <div className="absolute bottom-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border/40 z-10" style={{left: '320px'}}>
          <div className="p-6 max-w-4xl mx-auto">
            {/* Validation Message */}
            {/* {!validationState.isValid && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50 rounded-lg">
                <div className="flex items-start gap-2">
                  <div className="text-red-500 mt-0.5">⚠️</div>
                  <div>
                    <p className="text-sm font-medium text-red-800 dark:text-red-200">
                      Please complete the required filters
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-300 mt-1">
                      {validationState.message}
                    </p>
                  </div>
                </div>
              </div>
            )} */}
            
            <ChatForm
              isPending={isProcessing || !validationState.isValid}
              handleSubmit={handleSubmit}
            >
              {({ files, setFiles }) => (
                <MessageInput
                  value={input}
                  onChange={handleInputChange}
                  // allowAttachments  // Commented out to disable file attachments
                  // files={files}     // Commented out to disable file attachments
                  // setFiles={setFiles}  // Commented out to disable file attachments
                  stop={isProcessing ? stop : undefined}
                  isGenerating={isProcessing}
                  disabled={isProcessing}
                />
              )}
            </ChatForm>
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}

