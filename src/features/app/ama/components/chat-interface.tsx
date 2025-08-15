import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Settings, Bot, ChevronRight, Filter, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ChatMessages, ChatForm } from '@/components/ui/chat'
import { MessageInput } from '@/components/ui/message-input'
import { ChatMessage, type Message, ThinkingSection } from '@/components/ui/chat-message'
import { useChatMutation, useThinkingMutation, useAmaModelsQuery, useAmaDatasetsQuery } from '@/api/ama'
import { AmaMessage, AmaModelProvider, AmaResponseFormat } from '@/api/ama/ama.types'
import { useStreamingChat } from '@/api/ama/ama.streaming'
import { ChatSettings } from './chat-settings'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MultiSelect } from '@/components/multi-select'
import { DataTable } from './data-table'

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
  const [isFiltersOpen, setIsFiltersOpen] = useState(false)
  const [selectedDataset, setSelectedDataset] = useState('2025-06-25 Data (SC)')
  const [selectedResponseFormat, setSelectedResponseFormat] = useState<AmaResponseFormat>(AmaResponseFormat.JSON)
  const [timeRange, setTimeRange] = useState('all-time')
  const [selectedSentiments, setSelectedSentiments] = useState<string[]>(['positive', 'neutral', 'negative'])
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['service', 'features', 'pricing', 'support'])
  const [selectedProducts, setSelectedProducts] = useState<string[]>(['cards', 'loans', 'savings', 'investment'])
  const [useStreamingThinking, setUseStreamingThinking] = useState(true)
  const [streamingThinkingContent, setStreamingThinkingContent] = useState('')
  const [isSeparateApisProcessing, setIsSeparateApisProcessing] = useState(false)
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

  // Memoized streaming callback functions
  // Use refs to capture final values from streaming (avoid React state timing issues)
  const capturedThinkingRef = useRef('')
  const capturedResponseRef = useRef('')

  const onThinkingCallback = useCallback((content: string) => {
    console.log(`🧠 THINKING chunk received: ${content.length} chars`)
    console.log(`🧠 THINKING preview: ${content.substring(0, 150)}...`)
    setStreamingThinkingContent(content)
    capturedThinkingRef.current = content // Capture in ref (immediate update)
    console.log(`🧠 THINKING content set successfully`)
  }, [])
  
  const onResponseCallback = useCallback((content: string) => {
    // Real-time response content received from stream API
    console.log(`📄 RESPONSE chunk received: ${content.length} chars`)
    console.log(`📄 RESPONSE preview: ${content.substring(0, 150)}...`)
    capturedResponseRef.current = content // Capture in ref (immediate update)
    console.log(`📄 RESPONSE content set successfully`)
  }, [])
  
  const onCompleteCallback = useCallback((processingTime: number) => {
    console.log(`Streaming completed in ${processingTime}ms`)
    
    // The streaming hook will provide the final content through its internal state
    // We'll handle the message creation in the useEffect that watches for completion
    // Don't clear streamingThinkingContent here - let the final message creation handle the transition
  }, [])
  
  const onErrorCallback = useCallback((error: string) => {
    console.error('Streaming error:', error)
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

  // Note: Streaming completion is now handled in the dual API flow above

  // Memoized multiselect options
  const sentimentOptions = useMemo(() => [
    { label: 'Positive', value: 'positive' },
    { label: 'Neutral', value: 'neutral' },
    { label: 'Negative', value: 'negative' },
  ], [])

  const categoryOptions = useMemo(() => [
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

      // Use separate APIs approach: Thinking API + Chat API
      if (useStreamingThinking) {
        try {
          console.log('🚀 Starting separate APIs: Thinking API + Chat API')
          
          // Clear previous content
          capturedThinkingRef.current = ''
          capturedResponseRef.current = ''
          setIsRealTimeThinkingOpen(false)
          setStreamingThinkingContent('') // Start with no content
          
          // Show thinking indicator immediately
          setIsSeparateApisProcessing(true)
          setStreamingThinkingContent('Thinking...')
          setIsRealTimeThinkingOpen(true)
          
          // Step 1: Start thinking API and show real-time thinking
          console.log('🧠 Starting Thinking API...')
          const thinkingPromise = thinkingMutation.mutateAsync({
            question: currentInput,
            history: amaHistory,
            model: chatSettings.model,
            responseFormat: selectedResponseFormat,
            classificationSchemaIds: chatSettings.classificationSchemaIds,
            documentIds: chatSettings.documentIds,
            context: filterContext
          }).then(thinkingResponse => {
            // Update thinking content when available
            if (thinkingResponse.success && thinkingResponse.thinking) {
              setStreamingThinkingContent(thinkingResponse.thinking)
              capturedThinkingRef.current = thinkingResponse.thinking
            }
            return thinkingResponse
          })
          
          // Step 2: Start chat API for response
          console.log('💬 Starting Chat API...')  
          const chatPromise = chatMutation.mutateAsync({
            question: currentInput,
            history: amaHistory,
            model: chatSettings.model,
            responseFormat: selectedResponseFormat,
            classificationSchemaIds: chatSettings.classificationSchemaIds,
            documentIds: chatSettings.documentIds,
            context: filterContext
          })
          
          // Wait for both to complete
          const [thinkingResponse, chatResponse] = await Promise.all([thinkingPromise, chatPromise])
          
          console.log('✅ Both APIs completed')
          console.log(`📊 Thinking response:`, thinkingResponse)
          console.log(`📊 Chat response:`, chatResponse)
          
          // Extract content from responses
          const finalThinkingContent = thinkingResponse.success ? thinkingResponse.thinking : ''
          const chatData = chatResponse.success ? chatResponse.data : null
          
          console.log(`📊 Final thinking content: ${finalThinkingContent?.length || 0} chars`)
          console.log(`📊 Chat data available: ${!!chatData}`)
          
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
            console.log(`📋 ✅ Added thinking part: ${finalThinkingContent.length} chars`)
          } else {
            console.log(`❌ No thinking content from Thinking API`)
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
          
          // If there's table data, store it as JSON
          if (parsedResponse.tableData) {
            mainContent += '\n\n---SAMPLE_TABLE_DATA---\n' + JSON.stringify(parsedResponse.tableData)
          }
          
          // Add main text content part
          messageParts.push({
            type: 'text',
            text: mainContent
          })
          
          console.log(`📋 ✅ Added response content: ${mainContent.length} chars`)
          console.log(`📋 Total message parts: ${messageParts.length} (thinking + response)`)
          
          // Create the final message with parts structure
          const finalMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: mainContent || finalThinkingContent || 'No content available',
            parts: messageParts,
            createdAt: new Date(),
          }
          
          console.log('✅ Adding final message with separate APIs content')
          setMessages(prev => [...prev, finalMessage])
          
          // Clear the real-time thinking display and processing state
          setStreamingThinkingContent('')
          setIsSeparateApisProcessing(false)
            
        } catch (error) {
          console.error('❌ Separate APIs approach failed:', error)
          setStreamingThinkingContent('')
          setIsSeparateApisProcessing(false)
        }
        return // Early return for separate APIs approach
      }

      // Regular chat mutation for non-streaming
      const response = await chatMutation.mutateAsync({
        question: currentInput,
        history: amaHistory,
        model: chatSettings.model,
        responseFormat: selectedResponseFormat,
        classificationSchemaIds: chatSettings.classificationSchemaIds,
        documentIds: chatSettings.documentIds,
        context: filterContext
      })

      if (response.success) {
        const parsedResponse = parseResponse(response.data)
        
        // Create structured content that includes all sections
        let structuredContent = parsedResponse.explanation
        
        // Add thinking content if available
        if (response.thinking) {
          structuredContent += '\n\n---THINKING_CONTENT---\n' + response.thinking
        }
        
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
        
        // If there's table data, store it as JSON in the message content
        if (parsedResponse.tableData) {
          structuredContent = JSON.stringify(parsedResponse.tableData)
        } else {
          // Generate dynamic sample table data based on selected filters
          const generateSampleData = () => {
            const sentiments = selectedSentiments.length > 0 ? selectedSentiments : ['positive', 'negative', 'neutral']
            const categories = selectedCategories.length > 0 ? selectedCategories : ['service', 'features', 'pricing', 'support']
            const products = selectedProducts.length > 0 ? selectedProducts : ['cards', 'loans', 'savings', 'investment']
            
            const sampleTexts = [
              "The mobile app keeps crashing when I try to transfer money",
              "Excellent customer service, very helpful staff", 
              "Interest rates are too high compared to competitors",
              "The new credit card design is really nice",
              "Website is slow and sometimes doesn't load",
              "ATM network is extensive and convenient",
              "Long wait times at the branch",
              "Online banking interface is user-friendly",
              "Hidden fees are frustrating",
              "Great investment advisory services"
            ]
            
            const sampleData = []
            for (let i = 0; i < 8; i++) {
              const sentiment = sentiments[i % sentiments.length]
              const category = categories[i % categories.length] 
              const product = products[i % products.length]
              
              sampleData.push({
                uid: `${selectedDataset.slice(0,3)}_${String(i + 1).padStart(3, '0')}`,
                text: sampleTexts[i % sampleTexts.length],
                sentiment: sentiment.charAt(0).toUpperCase() + sentiment.slice(1),
                category: category.charAt(0).toUpperCase() + category.slice(1),
                product: product.charAt(0).toUpperCase() + product.slice(1),
                date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
                score: Math.round((Math.random() * 4 + 1) * 100) / 100,
                priority: ['High', 'Medium', 'Low'][i % 3]
              })
            }
            
            return sampleData
          }
          
          const sampleData = generateSampleData()
          
          // Add sample data to the structured content
          structuredContent += '\n\n---SAMPLE_TABLE_DATA---\n' + JSON.stringify(sampleData)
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
    // Look for common table data fields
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
      
      if (dataRecord.findings) {
        const findings = Array.isArray(dataRecord.findings) ? dataRecord.findings : [dataRecord.findings]
        insights.push(...findings.filter((f): f is string => f !== null && typeof f === 'string'))
      }
      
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
    // Implementation for stopping ongoing requests if needed
  }, [])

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
        const trimmedLine = line.trim()
        if (!trimmedLine) return
        
        // Handle numbered items with bold text (1. **Title:** content)
        if (/^\s*\d+\.\s+\*\*(.+?)\*\*/.test(line)) {
          const match = line.match(/^\s*(\d+)\.\s+\*\*(.+?)\*\*:?\s*(.*)$/)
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
          const formatted = trimmedLine.replace(/\*\*(.+?)\*\*:?\s*/g, '<strong class="font-semibold text-gray-900 dark:text-gray-100">$1</strong> ')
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
    console.log(`📝 Parsing structured content:`)
    console.log(`- Full content length: ${content.length}`)
    console.log(`- Content preview: ${content.substring(0, 200)}...`)
    
    const thinkingIndex = content.indexOf('\n\n---THINKING_CONTENT---\n')
    const additionalDataIndex = content.indexOf('\n\n---ADDITIONAL_DATA---\n')
    const sampleTableIndex = content.indexOf('\n\n---SAMPLE_TABLE_DATA---\n')
    
    console.log(`- Thinking marker found at: ${thinkingIndex}`)
    console.log(`- Additional data marker found at: ${additionalDataIndex}`)
    console.log(`- Sample table marker found at: ${sampleTableIndex}`)
    
    let mainContent = content
    let thinkingContent: string | null = null
    let feedbackDetails: string[] = []
    let overallAnalysis: string[] = []
    let tableData = null
    
    // Handle thinking content first
    if (thinkingIndex !== -1) {
      const nextIndex = Math.min(
        ...[additionalDataIndex, sampleTableIndex].filter(i => i > thinkingIndex && i !== -1)
      )
      const endIndex = nextIndex === Infinity ? content.length : nextIndex
      
      mainContent = content.slice(0, thinkingIndex)
      thinkingContent = content.slice(thinkingIndex + '\n\n---THINKING_CONTENT---\n'.length, endIndex).trim()
      
      console.log(`🧠 Parsing thinking content:`)
      console.log(`- Thinking index: ${thinkingIndex}`)
      console.log(`- End index: ${endIndex}`)
      console.log(`- Main content length after split: ${mainContent.length}`)
      console.log(`- Thinking content length: ${thinkingContent?.length || 0}`)
      console.log(`- Main content preview: ${mainContent.substring(0, 100)}...`)
      console.log(`- Thinking preview: ${thinkingContent?.substring(0, 100)}...`)
    } else {
      console.log(`⚠️ No thinking content markers found in content`)
    }
    
    // Check if mainContent is JSON format
    const trimmedMainContent = mainContent.trim()
    if (trimmedMainContent.startsWith('{') || trimmedMainContent.startsWith('[')) {
      console.log(`🔍 Detected JSON format content, parsing...`)
      try {
        const jsonData = JSON.parse(trimmedMainContent)
        console.log(`✅ Successfully parsed JSON:`, jsonData)
        
        // Parse the JSON response using existing parseResponse logic
        const parsed = parseResponse(jsonData)
        console.log(`📊 Parsed JSON result:`, parsed)
        
        // Update mainContent with formatted explanation
        mainContent = parsed.explanation || 'Analysis completed successfully.'
        
        // Extract additional data from parsed JSON
        if (parsed.feedbackDetails && parsed.feedbackDetails.length > 0) {
          feedbackDetails = parsed.feedbackDetails
        }
        if (parsed.overallAnalysis && parsed.overallAnalysis.length > 0) {
          overallAnalysis = parsed.overallAnalysis
        }
        if (parsed.tableData) {
          tableData = parsed.tableData
        }
        
        console.log(`📋 Extracted from JSON:`)
        console.log(`- Feedback details: ${feedbackDetails.length} items`)
        console.log(`- Overall analysis: ${overallAnalysis.length} items`)
        console.log(`- Table data: ${tableData ? 'Yes' : 'No'}`)
        
      } catch (error) {
        console.warn('❌ Failed to parse JSON content:', error)
        console.log('Using content as plain text instead')
        // Keep mainContent as is for text formatting
      }
    } else {
      console.log(`📄 Detected text format content`)
    }
    
    // Handle sample table data
    if (sampleTableIndex !== -1) {
      if (thinkingIndex === -1) {
        mainContent = content.slice(0, sampleTableIndex)
      }
      const tableDataStr = content.slice(sampleTableIndex + '\n\n---SAMPLE_TABLE_DATA---\n'.length)
      try {
        tableData = JSON.parse(tableDataStr)
      } catch (error) {
        console.warn('Failed to parse sample table data:', error)
      }
    }
    
    // Handle additional data
    if (additionalDataIndex !== -1 && (sampleTableIndex === -1 || additionalDataIndex < sampleTableIndex)) {
      mainContent = content.slice(0, additionalDataIndex)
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
        console.warn('Failed to parse additional data:', error)
      }
    }
    
    return {
      mainContent,
      thinkingContent,
      feedbackDetails,
      overallAnalysis,
      tableData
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
  const AssistantMessageComponent = useCallback(({ message, thinkingContent, feedbackDetails, overallAnalysis, tableData, mainContent }: {
    message: Message
    thinkingContent: string | null
    feedbackDetails: string[]
    overallAnalysis: string[]
    tableData: any
    mainContent: string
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
                {(feedbackDetails.length > 0 || overallAnalysis.length > 0 || tableData) && (
                  <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700/50 space-y-4">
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

  // State for thinking sections
  const [isRealTimeThinkingOpen, setIsRealTimeThinkingOpen] = useState(false)


  // Debug effect to track streamingThinkingContent changes
  useEffect(() => {
    console.log(`📝 streamingThinkingContent changed: ${streamingThinkingContent.length} chars`)
    if (streamingThinkingContent) {
      console.log(`📝 Content preview: ${streamingThinkingContent.substring(0, 200)}...`)
    }
  }, [streamingThinkingContent])

  // Main message component selector
  const AmaMessageComponent = useCallback(({ message }: { message: Message }) => {
    if (message.role === 'user') {
      return <UserMessageComponent message={message} />
    }

    console.log(`🔍 AmaMessageComponent rendering message:`, message)
    console.log(`🔍 Message has parts:`, !!message.parts)
    console.log(`🔍 Parts array:`, message.parts)
    
    // Check if message has parts array (new structured approach)
    if (message.parts && message.parts.length > 0) {
      console.log(`🔍 Using parts-based rendering`)
      
      // Extract thinking content from parts
      const thinkingPart = message.parts.find(part => part.type === 'reasoning')
      const textPart = message.parts.find(part => part.type === 'text')
      
      const thinkingContent = thinkingPart?.reasoning || ''
      const mainContent = textPart?.text || message.content || 'No content'
      
      console.log(`🔍 Extracted from parts - thinking: ${thinkingContent.length} chars, main: ${mainContent.length} chars`)
      
      return (
        <AssistantMessageComponent 
          message={message}
          thinkingContent={thinkingContent}
          feedbackDetails={[]}
          overallAnalysis={[]}
          tableData={null}
          mainContent={mainContent}
        />
      )
    }
    
    // Fallback to content parsing for backwards compatibility
    console.log(`🔍 Using content-based parsing (fallback)`)
    const { mainContent, thinkingContent, feedbackDetails, overallAnalysis, tableData } = parseStructuredContent(message.content)
    
    return (
      <AssistantMessageComponent 
        message={message}
        thinkingContent={thinkingContent}
        feedbackDetails={feedbackDetails}
        overallAnalysis={overallAnalysis}
        tableData={tableData}
        mainContent={mainContent}
      />
    )
  }, [parseStructuredContent, extractTableData])

  return (
    <div className="relative flex flex-col h-full">
      {/* Sticky Header within container */}
      <div className="sticky top-0 z-20 bg-background border-b border-border/40">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center">
              <Bot className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="font-medium text-foreground">AMA</h1>
          </div>
          <div className="flex items-center gap-2">
            {/* Filter Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsFiltersOpen(!isFiltersOpen)}
              className="h-8 w-8 p-0"
            >
              <Filter className="h-4 w-4" />
            </Button>
            
            {/* <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className="h-8 w-8 p-0"
            >
              <Settings className="h-4 w-4" />
            </Button> */}
            {/* <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              disabled={messages.length === 0}
              className="h-8 w-8 p-0"
            >
              <Bot className="h-4 w-4" />
            </Button> */}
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
      <div className="flex-1 flex flex-col">
        {/* Messages Container */}
        <div className="flex-1 overflow-hidden">
          {messages.length > 0 ? (
            <ChatMessages messages={messages}>
              <div className="space-y-6 overflow-visible pb-32 pt-8 px-6 max-w-6xl mx-auto">
                {messages.map((message, index) => (
                  <AmaMessageComponent key={message.id || index} message={message} />
                ))}
                
                {/* Real-time collapsible thinking section */}
                {useStreamingThinking && (isStreaming || isSeparateApisProcessing) && streamingThinkingContent && (
                  <div className="flex justify-start mb-8">
                    <div className="max-w-4xl w-full">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 max-w-3xl">
                          <ThinkingSection
                            content={streamingThinkingContent}
                            isOpen={isRealTimeThinkingOpen}
                            onToggle={setIsRealTimeThinkingOpen}
                            isProcessing={true}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Simple spinner when no thinking content yet */}
                {useStreamingThinking && (isStreaming || isSeparateApisProcessing) && !streamingThinkingContent && (
                  <div className="flex justify-start mb-8">
                    <div className="max-w-4xl w-full">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 max-w-3xl">
                          <div className="bg-white dark:bg-gray-900/80 rounded-xl px-6 py-5 border border-gray-200 dark:border-gray-700/50 shadow-sm">
                            <div className="flex items-center gap-3">
                              {/* Simple spinner */}
                              <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin"></div>
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                thinking...
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Regular loading state */}
                {!useStreamingThinking && chatMutation.isPending && (
                  <div className="flex justify-center py-2">
                    <div className="animate-pulse text-muted-foreground">Thinking...</div>
                  </div>
                )}
              </div>
            </ChatMessages>
          ) : (
            <div className="flex-1 flex items-center justify-center pb-24">
              <div className="text-center">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center mb-4 mx-auto">
                  <Bot className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  Ask me anything
                </h2>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  I can help you analyze data, answer questions, and provide insights. What would you like to explore?
                </p>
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

      {/* Right Overlay Filters Panel */}
      {isFiltersOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
            onClick={() => setIsFiltersOpen(false)}
          />
          
          {/* Filters Panel */}
          <div className="fixed top-0 right-0 h-full w-80 bg-background border-l border-border shadow-xl z-50 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Filters</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsFiltersOpen(false)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Content */}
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
                          <SelectItem value={AmaModelProvider.GEMINI}>Gemini</SelectItem>
                          <SelectItem value={AmaModelProvider.CLAUDE}>Claude</SelectItem>
                          <SelectItem value={AmaModelProvider.GPT4}>GPT-4</SelectItem>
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
                          <SelectItem value="2025-06-25 Data (SC)">2025-06-25 Data (SC)</SelectItem>
                          <SelectItem value="2025-06-25 Data (HSBC)">2025-06-25 Data (HSBC)</SelectItem>
                          <SelectItem value="2025-06-25 Data (BOC)">2025-06-25 Data (BOC)</SelectItem>
                          <SelectItem value="2025-06-25 Data (BAE)">2025-06-25 Data (BAE)</SelectItem>
                          <SelectItem value="2025-06-25 Data (DBS)">2025-06-25 Data (DBS)</SelectItem>
                          <SelectItem value="2025-06-25 Data (Citi)">2025-06-25 Data (Citi)</SelectItem>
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
                      <SelectItem value="30-days">Last 30 days</SelectItem>
                      <SelectItem value="60-days">Last 60 days</SelectItem>
                      <SelectItem value="90-days">Last 90 days</SelectItem>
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
                      onClick={() => setUseStreamingThinking(!useStreamingThinking)}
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
                    Show AI's thinking process in real-time as it analyzes your question
                  </p>
                </div>
              </div>
            </div>
            
            {/* Footer */}
            <div className="p-4 border-t border-border bg-muted/30">
              <div className="flex items-center justify-between gap-3">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => {
                    setSelectedDataset('2025-06-25 Data (SC)')
                    setSelectedResponseFormat(AmaResponseFormat.JSON)
                    setTimeRange('all-time')
                    setSelectedSentiments(['positive', 'neutral', 'negative'])
                    setSelectedCategories(['service', 'features', 'pricing', 'support'])
                    setSelectedProducts(['cards', 'loans', 'savings', 'investment'])
                  }}
                >
                  Reset All
                </Button>
                <Button 
                  size="sm" 
                  className="flex-1"
                  onClick={() => {
                    // Apply filters logic here
                    setIsFiltersOpen(false)
                  }}
                >
                  Apply Filters
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

