import React, { useState, useCallback, useMemo, useRef } from 'react'
import { ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ChatMessages, ChatForm } from '@/components/ui/chat'
import { MessageInput } from '@/components/ui/message-input'
import { type Message, ThinkingSection } from '@/components/ui/chat-message'
import { useChatMutation, useThinkingMutation, useAmaModelsQuery, useAmaDatasetsQuery, useDatasetChartsQuery } from '@/api/ama'
// import { useStreamingThinking } from '@/api/ama/ama.hooks.simple'
import { AmaMessage, AmaModelProvider, AmaResponseFormat } from '@/api/ama/ama.types'
import { useStreamingChat } from '@/api/ama/ama.streaming'
import { ChatSettings } from './chat-settings'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MultiSelect } from '@/components/multi-select'
import { DataTable } from './data-table'
import { DatasetCharts } from '@/components/charts/dataset-charts'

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
  model = AmaModelProvider.GEMINI,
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
  const [selectedDataset, setSelectedDataset] = useState('2025-05-07 Data')
  const [selectedResponseFormat, setSelectedResponseFormat] = useState<AmaResponseFormat>(AmaResponseFormat.JSON)
  const [timeRange, setTimeRange] = useState('all-time')
  const [selectedSentiments, setSelectedSentiments] = useState<string[]>(['positive', 'neutral', 'negative'])
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['Customer Experience', 'service', 'features', 'pricing', 'support'])
  const [selectedProducts, setSelectedProducts] = useState<string[]>(['cards', 'loans', 'savings', 'investment'])
  const [useStreamingThinking, setUseStreamingThinking] = useState(false)
  
  // Debug useStreamingThinking state changes
  React.useEffect(() => {
    console.log('useStreamingThinking state changed to:', useStreamingThinking)
  }, [useStreamingThinking])
  const [streamingThinkingContent, setStreamingThinkingContent] = useState('')
  const [currentThinkingTitle, setCurrentThinkingTitle] = useState('')
  const [isSeparateApisProcessing, setIsSeparateApisProcessing] = useState(false)
  const [isStreamingThinking, setIsStreamingThinking] = useState(false)
  const [isRealTimeThinkingOpen, setIsRealTimeThinkingOpen] = useState(false)
  const [chatSettings, setChatSettings] = useState({
    model,
    responseFormat,
    classificationSchemaIds,
    documentIds
  })

  const chatMutation = useChatMutation()
  const thinkingMutation = useThinkingMutation()
  const { data: modelsData, isLoading: modelsLoading } = useAmaModelsQuery()
  const { data: datasetsData, isLoading: datasetsLoading } = useAmaDatasetsQuery()
  
  // Chart data query - only fetch when no messages
  const shouldFetchCharts = messages.length === 0
  const chartFilters = useMemo(() => ({
    dataset: selectedDataset,
    timeRange,
    sentiments: selectedSentiments,
    categories: selectedCategories,
    products: selectedProducts
  }), [selectedDataset, timeRange, selectedSentiments, selectedCategories, selectedProducts])
  
  const { data: chartsData, isLoading: chartsLoading, error: chartsError } = useDatasetChartsQuery(chartFilters, {
    enabled: shouldFetchCharts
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

  // Streaming thinking hook - real API implementation
  const createStreamingThinking = () => {
    const startStreaming = (request: any, callbacks: any) => {
      console.log('Starting real thinking stream with request:', request)
      
      let aborted = false
      
      const startStream = async () => {
        try {
          console.log('Making streaming API request to: http://localhost:3001/ama/thinking/stream')
          const response = await fetch('http://localhost:3001/ama/thinking/stream', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(request),
          })

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`)
          }

          const data = await response.json()
          console.log('Received response from thinking stream:', data)
          
          // Since this is now a regular HTTP response, we'll simulate the streaming
          // In the future, this should be replaced with actual SSE implementation
          callbacks.onThinkingTitle?.('Understanding the request...')
          
          setTimeout(() => {
            callbacks.onThinkingTitle?.('Analyzing the data...')
          }, 1000)
          
          setTimeout(() => {
            callbacks.onThinkingTitle?.('Generating insights...')
          }, 2000)
          
          setTimeout(() => {
            callbacks.onComplete?.({ processingTime: 3000 })
          }, 3000)
          
        } catch (error) {
          console.error('Error in thinking stream:', error)
          callbacks.onError?.(error instanceof Error ? error.message : 'Unknown error')
        }
      }

      startStream()

      return () => {
        aborted = true
        console.log('Thinking stream cleanup called')
      }
    }
    return { startStreaming }
  }
  
  const { startStreaming: startThinkingStream } = createStreamingThinking()

  // Note: Streaming completion is now handled in the dual API flow above

  // Memoized multiselect options
  const sentimentOptions = useMemo(() => [
    { label: 'Positive', value: 'positive' },
    { label: 'Neutral', value: 'neutral' },
    { label: 'Negative', value: 'negative' },
  ], [])

  const categoryOptions = useMemo(() => [
    { label: 'Customer Experience', value: 'Customer Experience' },
    { label: 'Service Quality', value: 'service' },
    { label: 'Product Features', value: 'features' },
    { label: 'Pricing', value: 'pricing' },
    { label: 'Customer Support', value: 'support' },
  ], [])

  const productOptions = useMemo(() => [
    { label: 'Credit Cards', value: 'cards' },
    { label: 'Loans', value: 'loans' },
    { label: 'Savings Accounts', value: 'savings' },
    { label: 'Investment Products', value: 'investment' },
  ], [])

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

  const handleSubmit = useCallback(async (event?: { preventDefault?: () => void }) => {
    event?.preventDefault()
    
    if (!input.trim() || chatMutation.isPending || isStreaming || isSeparateApisProcessing) {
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

    try {
      // Convert messages back to AMA format for the API
      const amaHistory: AmaMessage[] = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))

      // Include filter values in context
      const filterContext = {
        ...context,
        filters: {
          dataset: selectedDataset,
          responseFormat: selectedResponseFormat,
          timeRange,
          sentiments: selectedSentiments,
          categories: selectedCategories,
          products: selectedProducts
        }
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
          
          // Show thinking indicator immediately
          setIsSeparateApisProcessing(true)
          setIsStreamingThinking(true)
          setCurrentThinkingTitle('Thinking...')
          setIsRealTimeThinkingOpen(true)
          
          // Start streaming thinking API and wait for completion
          const streamingPromise = new Promise((resolve, reject) => {
            const cleanupThinkingStream = startThinkingStream(
              {
                question: currentInput,
                history: amaHistory,
                model: chatSettings.model,
                responseFormat: selectedResponseFormat,
                classificationSchemaIds: chatSettings.classificationSchemaIds,
                documentIds: chatSettings.documentIds,
                context: filterContext
              },
              {
                onThinkingTitle: (title: string) => {
                  console.log('Callback: onThinkingTitle called with:', title)
                  setCurrentThinkingTitle(title)
                  setStreamingThinkingContent(prev => prev + '\n' + title) // Accumulate thinking content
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
          
          // Wait for streaming to complete before proceeding
          await streamingPromise
          
          // Now get the final response using regular chat API
          console.log('Thinking completed, now getting final response via chat API')
          const chatResponse = await chatMutation.mutateAsync({
            question: currentInput,
            history: amaHistory,
            model: chatSettings.model,
            responseFormat: selectedResponseFormat,
            classificationSchemaIds: chatSettings.classificationSchemaIds,
            documentIds: chatSettings.documentIds,
            context: filterContext
          })
          
          // Extract content from responses  
          const finalThinkingContent = streamingThinkingContent || '' // Use the accumulated streaming content
          const chatData = chatResponse.success ? chatResponse.data : null
          
          // Parse the response content from chat API
          const parsedResponse = parseResponse(chatData)
          
          // Create message parts with separate thinking and content sections  
          const messageParts: Array<{ type: 'reasoning'; reasoning: string } | { type: 'text'; text: string }> = []
          
          // Add thinking part if available (collapsible)
          if (finalThinkingContent) {
            const reasoningPart = {
              type: 'reasoning' as const,
              reasoning: finalThinkingContent
            }
            messageParts.push(reasoningPart)
          }
          
          // Create main content with additional sections
          let mainContent = parsedResponse.explanation
          
          // Add additional sections to the content
          if (parsedResponse.feedbackDetails.length > 0 || parsedResponse.overallAnalysis.length > 0) {
            mainContent += '\n\n---ADDITIONAL_DATA---\n'
            
            if (parsedResponse.feedbackDetails.length > 0) {
              mainContent += `FEEDBACK_DETAILS:${JSON.stringify(parsedResponse.feedbackDetails)}\n`
            }
            
            if (parsedResponse.overallAnalysis.length > 0) {
              mainContent += `OVERALL_ANALYSIS:${JSON.stringify(parsedResponse.overallAnalysis)}\n`
            }
          }
          
          // Only use actual table data from API response
          if (parsedResponse.tableData) {
            mainContent += '\n\n---SAMPLE_TABLE_DATA---\n' + JSON.stringify(parsedResponse.tableData)
          }
          
          // Add main text content part
          messageParts.push({
            type: 'text',
            text: mainContent
          })
          
          // Create the final message with parts structure
          const finalMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: mainContent || finalThinkingContent || 'No content available',
            parts: messageParts,
            createdAt: new Date(),
          }
          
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
      setCurrentThinkingTitle('Thinking...')
      
      const response = await chatMutation.mutateAsync({
        question: currentInput,
        history: amaHistory,
        model: chatSettings.model,
        responseFormat: selectedResponseFormat,
        classificationSchemaIds: chatSettings.classificationSchemaIds,
        documentIds: chatSettings.documentIds,
        context: filterContext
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
        }
        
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
    thinkingMutation.reset()
    
    // Stop streaming operations
    stopStreaming()
    
    // Clear processing states
    setIsSeparateApisProcessing(false)
    setIsStreamingThinking(false)
    setCurrentThinkingTitle('')
    setStreamingThinkingContent('')
  }, [chatMutation, thinkingMutation, stopStreaming])

  // Helper function to format main response content with proper line breaks and formatting
  const formatMainContent = useCallback((content: string) => {
    if (!content) return null

    // Split content into paragraphs and process each one
    const paragraphs = content.split(/\n\s*\n/)
    const formattedElements: React.ReactNode[] = []
    
    paragraphs.forEach((paragraph, paragraphIndex) => {
      const lines = paragraph.split('\n')
      const paragraphElements: React.ReactNode[] = []
      
      lines.forEach((line, lineIndex) => {
        let trimmedLine = line.trim()
        if (!trimmedLine) return
        
        // Clean up excessive markdown symbols
        trimmedLine = trimmedLine.replace(/^\*{3,}\s*/, '') // Remove *** at start
        trimmedLine = trimmedLine.replace(/\s*\*{3,}$/, '') // Remove *** at end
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
        // Handle standalone bold text as subheadings (**text:** or **text**)
        else if (/^\s*\*\*(.+?)\*\*:?\s*$/.test(trimmedLine)) {
          const match = trimmedLine.match(/^\s*\*\*(.+?)\*\*:?\s*$/)
          if (match) {
            paragraphElements.push(
              <div key={`${paragraphIndex}-${lineIndex}`} className="mb-3 mt-5">
                <h3 className="text-gray-900 dark:text-gray-100 text-lg font-semibold">{match[1]}</h3>
              </div>
            )
          }
        }
        // Handle bullet points with asterisks (* **text:** content)
        else if (/^\s*\*\s+/.test(line)) {
          const bulletContent = line.replace(/^\s*\*\s+/, '').trim()
          // Check for bold text within bullet points
          const formatted = bulletContent.replace(/\*\*(.+?)\*\*:?\s*/g, '<strong class="font-semibold text-gray-900 dark:text-gray-100">$1:</strong> ')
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
          
          if (!cleanedLine.trim()) return
          
          const formatted = cleanedLine.replace(/\*\*(.+?)\*\*:?\s*/g, '<strong class="font-semibold text-gray-900 dark:text-gray-100">$1</strong> ')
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
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-1.5 h-1.5 bg-gray-600 dark:bg-gray-400 rounded-full"></div>
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    Query
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    {message.createdAt.toLocaleTimeString()}
                  </span>
                </div>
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
  const AssistantMessageComponent = useCallback(({ message, thinkingContent, feedbackDetails, overallAnalysis, tableData, mainContent, insights }: {
    message: Message
    thinkingContent: string | null
    feedbackDetails: string[]
    overallAnalysis: string[]
    tableData: any
    mainContent: string
    insights?: string[]
  }) => {
    // Local state for this message's thinking section
    const [isThinkingOpen, setIsThinkingOpen] = useState(false)
    return (
      <div className="flex justify-start mb-8">
        <div className="max-w-4xl w-full">
          <div className="flex items-start gap-4">
            <div className="flex-1 max-w-3xl space-y-4">
              <div className="bg-white dark:bg-gray-900/80 rounded-xl px-6 py-5 border border-gray-200 dark:border-gray-700/50 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-1.5 h-1.5 bg-indigo-600 dark:bg-indigo-400 rounded-full"></div>
                  <span className="text-xs font-medium text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                    Analysis
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    {message.createdAt.toLocaleTimeString()}
                  </span>
                </div>
                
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
                  {formatMainContent(mainContent)}
                </div>
                
                {/* Additional Data Sections */}
                {(insights && insights.length > 0 || feedbackDetails.length > 0 || overallAnalysis.length > 0 || tableData) && (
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
                                      {insight}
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
                                      {detail}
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
                                      {analysis}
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
                          <span>📊 Data Table ({Array.isArray(tableData) ? tableData.length : 1} rows)</span>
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
  const AmaMessageComponent = useCallback(({ message }: { message: Message }) => {
    if (message.role === 'user') {
      return <UserMessageComponent message={message} />
    }

    // Check if message has parts array (new structured approach)
    if (message.parts && message.parts.length > 0) {
      // Extract thinking content from parts
      const thinkingPart = message.parts.find(part => part.type === 'reasoning')
      const textPart = message.parts.find(part => part.type === 'text')
      
      const thinkingContent = thinkingPart?.reasoning || ''
      const mainContent = textPart?.text || message.content || 'No content'
      
      // Parse the structured content to extract table data and other sections
      const parsed = parseStructuredContent(mainContent)
      
      return (
        <AssistantMessageComponent 
          message={message}
          thinkingContent={thinkingContent}
          feedbackDetails={parsed.feedbackDetails}
          overallAnalysis={parsed.overallAnalysis}
          tableData={parsed.tableData}
          mainContent={parsed.mainContent}
          insights={parsed.insights}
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
      />
    )
  }, [parseStructuredContent, extractTableData])

  return (
    <div className="relative flex h-full overflow-hidden">
      {/* Left Sidebar - Always Visible Filters */}
      <div className="w-80 bg-background border-r border-border flex flex-col h-full">
        {/* Sidebar Header - Sticky */}
        <div className="sticky top-0 z-10 bg-background flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">Filters</h2>
        </div>
        
        {/* Sidebar Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-6">
            {/* Model Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">AI Model</label>
              <Select
                value={chatSettings.model}
                onValueChange={(value) => setChatSettings(prev => ({ ...prev, model: value as AmaModelProvider }))}
                disabled={modelsLoading || chatMutation.isPending}
              >
                <SelectTrigger className="w-full h-9">
                  <SelectValue placeholder="Select AI model" />
                </SelectTrigger>
                <SelectContent>
                  {modelsData?.data?.map((model: any) => (
                    <SelectItem key={model.value} value={model.value}>
                      <span className="text-sm">{model.label}</span>
                    </SelectItem>
                  )) || (
                    // Fallback options if API data isn't available
                    <>
                      <SelectItem value={AmaModelProvider.GEMINI25PRO}>Gemini 2.5 pro</SelectItem>
                      <SelectItem value={AmaModelProvider.OPENAI}>OPEN AI</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Dataset Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Dataset</label>
              <Select
                value={selectedDataset}
                onValueChange={setSelectedDataset}
                disabled={datasetsLoading || chatMutation.isPending}
              >
                <SelectTrigger className="w-full h-9">
                  <SelectValue placeholder="Select dataset" />
                </SelectTrigger>
                <SelectContent>
                  {datasetsData?.datasets?.map((dataset: string) => (
                    <SelectItem key={dataset} value={dataset}>
                      <span className="text-sm">{dataset}</span>
                    </SelectItem>
                  )) || (
                    // Fallback options if API data isn't available
                    <>
                      <SelectItem value="2025-05-07 Data">2025-05-07 Data</SelectItem>
                      <SelectItem value="2025-03-24 Data">2025-03-24 Data</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Response Format Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Response Format</label>
              <Select
                value={selectedResponseFormat}
                onValueChange={(value) => setSelectedResponseFormat(value as AmaResponseFormat)}
                disabled={chatMutation.isPending}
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
            </div>

            {/* Time Range Filter */}
            <div className="space-y-3">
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
            </div>
            
            {/* Sentiment Filter */}
            <div className="flex flex-col space-y-2 w-full">
              <label className="text-sm font-medium text-foreground">Sentiment</label>
              <MultiSelect
                options={sentimentOptions}
                onValueChange={setSelectedSentiments}
                defaultValue={selectedSentiments}
                placeholder="Select sentiments"
                maxCount={3}
                className="w-full block"
              />
            </div>
            
            {/* Category Filter */}
            <div className="flex flex-col space-y-2 w-full">
              <label className="text-sm font-medium text-foreground">Category</label>
              <MultiSelect
                options={categoryOptions}
                onValueChange={setSelectedCategories}
                defaultValue={selectedCategories}
                placeholder="Select categories"
                maxCount={4}
                className="w-full"
              />
            </div>
            
            {/* Products Filter */}
            <div className="flex flex-col space-y-2 w-full">
              <label className="text-sm font-medium text-foreground">Products</label>
              <MultiSelect
                options={productOptions}
                onValueChange={setSelectedProducts}
                defaultValue={selectedProducts}
                placeholder="Select products"
                maxCount={4}
                className="w-full"
              />
            </div>

            {/* Real-time Thinking Toggle */}
            <div className="flex flex-col space-y-2 w-full pt-4 border-t border-border">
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
            </div>
          </div>
        </div>
        
        {/* Sidebar Footer */}
        <div className="p-4 border-t border-border bg-muted/30">
          <div className="flex items-center justify-between gap-3">
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1"
              onClick={() => {
                setSelectedDataset('2025-05-07 Data')
                setSelectedResponseFormat(AmaResponseFormat.JSON)
                setTimeRange('all-time')
                setSelectedSentiments(['positive', 'neutral', 'negative'])
                setSelectedCategories(['Customer Experience', 'service', 'features', 'pricing', 'support'])
                setSelectedProducts(['cards', 'loans', 'savings', 'investment'])
              }}
            >
              Reset All
            </Button>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full min-h-0">
        {/* Chat Header */}
        <div className="sticky top-0 z-20 bg-background border-b border-border/40">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
                <img src="/images/social_link.png" alt="CMRS Logo" className="h-9 w-20 object-contain" />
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
        <div className="flex-1 overflow-y-auto">
          {messages.length > 0 ? (
            <ChatMessages messages={messages}>
              <div className="space-y-6 pb-32 pt-8 px-6 max-w-6xl mx-auto">
                {messages.map((message, index) => (
                  <AmaMessageComponent key={message.id || index} message={message} />
                ))}
                
                {/* Single thinking display - handles both streaming and regular modes */}
                {(isStreaming || isSeparateApisProcessing || chatMutation.isPending) && (
                  <div className="flex justify-start mb-8">
                    <div className="max-w-4xl w-full">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 max-w-3xl">
                          {/* Show collapsible thinking section if we have streaming content */}
                          {streamingThinkingContent ? (
                            <ThinkingSection
                              content={streamingThinkingContent}
                              isOpen={isRealTimeThinkingOpen}
                              onToggle={setIsRealTimeThinkingOpen}
                              isProcessing={isStreaming || isSeparateApisProcessing}
                            />
                          ) : (
                            /* Show simple spinner with current thinking title */
                            <div className="bg-white dark:bg-gray-900/80 rounded-xl px-6 py-5 border border-gray-200 dark:border-gray-700/50 shadow-sm">
                              <div className="flex items-center gap-3">
                                <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin"></div>
                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                  ⏳ <strong>{currentThinkingTitle || 'Thinking...'}</strong>
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ChatMessages>
          ) : (
            <div className="flex-1 overflow-y-auto pb-24">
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
                ) : chartsLoading ? (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Dataset Overview</h2>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          Loading dataset statistics...
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm min-h-[400px] flex items-center justify-center">
                          <div className="flex items-center gap-3">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            <span className="text-gray-600 dark:text-gray-400">Loading chart...</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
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
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Input Form at bottom of container */}
        <div className="sticky bottom-0 bg-background/95 backdrop-blur-sm border-t border-border/40 z-10">
          <div className="p-6 max-w-6xl mx-auto">
            <ChatForm
              isPending={chatMutation.isPending}
              handleSubmit={handleSubmit}
            >
              {({ files, setFiles }) => (
                <MessageInput
                  value={input}
                  onChange={handleInputChange}
                  // allowAttachments  // Commented out to disable file attachments
                  // files={files}     // Commented out to disable file attachments
                  // setFiles={setFiles}  // Commented out to disable file attachments
                  stop={stop}
                  isGenerating={chatMutation.isPending}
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

