import React, { useState, useCallback } from 'react'
import { Settings, Bot, ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Chat, ChatContainer, ChatMessages, ChatForm } from '@/components/ui/chat'
import { MessageInput } from '@/components/ui/message-input'
import { PromptSuggestions } from '@/components/ui/prompt-suggestions'
import { ChatMessage, type Message } from '@/components/ui/chat-message'
import { useChatMutation, useAmaModelsQuery } from '@/api/ama'
import { AmaMessage, AmaModelProvider, AmaResponseFormat } from '@/api/ama/ama.types'
import { ChatSettings } from './chat-settings'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'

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
  const [chatSettings, setChatSettings] = useState({
    model,
    responseFormat,
    classificationSchemaIds,
    documentIds
  })

  const chatMutation = useChatMutation()
  const { data: modelsData, isLoading: modelsLoading } = useAmaModelsQuery()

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
    
    if (!input.trim() || chatMutation.isPending) {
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

      const response = await chatMutation.mutateAsync({
        question: currentInput,
        history: amaHistory,
        model: chatSettings.model,
        responseFormat: chatSettings.responseFormat,
        classificationSchemaIds: chatSettings.classificationSchemaIds,
        documentIds: chatSettings.documentIds,
        context
      })

      if (response.success) {
        const parsedResponse = parseResponse(response.data)
        
        // Create structured content that includes all sections
        let structuredContent = parsedResponse.explanation
        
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
  }, [input, chatMutation, messages, chatSettings, context])

  const parseResponse = (data: unknown) => {
    if (typeof data === 'string') {
      return { explanation: data, insights: [], feedbackDetails: [], overallAnalysis: [] }
    }

    if (typeof data === 'object' && data !== null) {
      // Handle structured JSON response
      if (Array.isArray(data)) {
        const insights = data.map((item) => {
          if (typeof item === 'object' && item !== null && 'answer' in item) {
            return (item as { answer: string }).answer
          }
          return typeof item === 'string' ? item : JSON.stringify(item)
        })
        return { explanation: 'Here are the results:', insights, feedbackDetails: [], overallAnalysis: [] }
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

      return { 
        explanation, 
        insights,
        feedbackDetails,
        overallAnalysis
      }
    }

    return { explanation: String(data), insights: [], feedbackDetails: [], overallAnalysis: [] }
  }

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }, [])

  const clearChat = useCallback(() => {
    setMessages([])
  }, [])

  const stop = useCallback(() => {
    // Implementation for stopping ongoing requests if needed
  }, [])

  // Helper function to parse structured content
  const parseStructuredContent = useCallback((content: string) => {
    const additionalDataIndex = content.indexOf('\n\n---ADDITIONAL_DATA---\n')
    
    if (additionalDataIndex === -1) {
      return {
        mainContent: content,
        feedbackDetails: [],
        overallAnalysis: []
      }
    }
    
    const mainContent = content.slice(0, additionalDataIndex)
    const additionalData = content.slice(additionalDataIndex)
    
    const feedbackMatch = additionalData.match(/FEEDBACK_DETAILS:(.+?)(?:\n|$)/)
    const analysisMatch = additionalData.match(/OVERALL_ANALYSIS:(.+?)(?:\n|$)/)
    
    let feedbackDetails: string[] = []
    let overallAnalysis: string[] = []
    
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
    
    return {
      mainContent,
      feedbackDetails,
      overallAnalysis
    }
  }, [])

  // Custom message component for AMA
  const AmaMessageComponent = useCallback(({ message }: { message: Message }) => {
    if (message.role === 'user') {
      return <ChatMessage {...message} />
    }

    const { mainContent, feedbackDetails, overallAnalysis } = parseStructuredContent(message.content)
    
    return (
      <div className="space-y-4">
        {/* Main message content */}
        <ChatMessage
          {...message}
          content={mainContent}
        />
        
        {/* Feedback Details Collapsible */}
        {feedbackDetails.length > 0 && (
          <div className="ml-10">
            <Collapsible>
              <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors py-2">
                <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                <span>Feedback Details ({feedbackDetails.length})</span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="mt-2 pl-6 space-y-2">
                  {feedbackDetails.map((detail, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-violet-500 flex-shrink-0 mt-2" />
                      <div className="text-sm text-foreground leading-relaxed">
                        {detail}
                      </div>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}
        
        {/* Overall Analysis Collapsible */}
        {overallAnalysis.length > 0 && (
          <div className="ml-10">
            <Collapsible>
              <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors py-2">
                <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                <span>Overall Analysis ({overallAnalysis.length})</span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="mt-2 pl-6 space-y-2">
                  {overallAnalysis.map((analysis, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0 mt-2" />
                      <div className="text-sm text-foreground leading-relaxed">
                        {analysis}
                      </div>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}
      </div>
    )
  }, [parseStructuredContent])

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
            {/* Model Selection Dropdown */}
            <Select
              value={chatSettings.model}
              onValueChange={(value) => setChatSettings(prev => ({ ...prev, model: value as AmaModelProvider }))}
              disabled={modelsLoading || chatMutation.isPending}
            >
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue placeholder="Model" />
              </SelectTrigger>
              <SelectContent>
                {modelsData?.data?.map((model: any) => (
                  <SelectItem key={model.value} value={model.value}>
                    <span className="text-xs">{model.label}</span>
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
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className="h-8 w-8 p-0"
            >
              <Settings className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              disabled={messages.length === 0}
              className="h-8 w-8 p-0"
            >
              <Bot className="h-4 w-4" />
            </Button>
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
              <div className="space-y-4 overflow-visible pb-24 pt-4">
                {messages.map((message, index) => (
                  <AmaMessageComponent key={message.id || index} message={message} />
                ))}
                {chatMutation.isPending && (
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
          <div className="p-4">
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
  )
}

