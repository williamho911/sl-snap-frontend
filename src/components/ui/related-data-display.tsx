import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Database, FileText, Hash } from 'lucide-react'
import { ErrorBoundary } from '@/components/ui/error-boundary'

interface RelatedDataItem {
  answer: string
  UIDs: string[]
  chunk_index?: number
  record_count?: number
}

interface RelatedDataDisplayProps {
  className?: string
}

// Global state to store the latest related data and streaming state
let globalRelatedData: RelatedDataItem[] = []
let globalIsStreaming: boolean = false
let globalSubscribers: ((data: RelatedDataItem[], isStreaming: boolean) => void)[] = []

// Global function to update related data (called from streaming hooks)
export const updateGlobalRelatedData = (data: RelatedDataItem[]) => {
  globalRelatedData = data
  // Don't show data until streaming is complete
  globalSubscribers.forEach(callback => callback(data, globalIsStreaming))
}

// Global function to set streaming state
export const setGlobalStreamingState = (isStreaming: boolean) => {
  globalIsStreaming = isStreaming
  globalSubscribers.forEach(callback => callback(globalRelatedData, isStreaming))
}

// Global function to clear related data
export const clearGlobalRelatedData = () => {
  globalRelatedData = []
  globalIsStreaming = false
  globalSubscribers.forEach(callback => callback([], false))
}

export function RelatedDataDisplay({ className = '' }: RelatedDataDisplayProps) {
  const [relatedData, setRelatedData] = useState<RelatedDataItem[]>(globalRelatedData)
  const [isStreaming, setIsStreaming] = useState<boolean>(globalIsStreaming)

  useEffect(() => {  
    // Subscribe to global updates
    const updateCallback = (data: RelatedDataItem[], streamingState: boolean) => {
      setRelatedData(data)
      setIsStreaming(streamingState)
    }
    
    globalSubscribers.push(updateCallback)
    
    // Cleanup subscription on unmount
    return () => {
      const index = globalSubscribers.indexOf(updateCallback)
      if (index > -1) {
        globalSubscribers.splice(index, 1)
      }
    }
  }, [])
  
  // Only show if we have data AND streaming is complete
  if (relatedData.length === 0 || isStreaming) {
    // Don't render anything if there's no data - this component should only appear when there's actual related data
    return null
  }

  const totalUIDs = relatedData.reduce((sum, item) => sum + (item.UIDs?.length ?? 0), 0)

  return (
    <ErrorBoundary level='component' name='Related data'>
      <Card className={`w-full mt-4 ${className}`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Database className="h-5 w-5" />
            Related Data Sources
          </CardTitle>
          <CardDescription>
            Found {totalUIDs} database records across {relatedData.length} data chunk(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px] w-full">
            <div className="space-y-4">
              {relatedData.map((item, index) => {
                const uids = item.UIDs ?? []
                const answer = item.answer ?? ''
                return (
                  <div key={index} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium text-sm">
                          Analysis Chunk {(item.chunk_index ?? index) + 1}
                        </span>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {uids.length} records
                      </Badge>
                    </div>

                    <div className="text-sm text-muted-foreground line-clamp-3">
                      {answer.substring(0, 200)}
                      {answer.length > 200 && '...'}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <Hash className="h-3 w-3" />
                        Database Record UIDs ({uids.length} total):
                      </div>
                      <div className="h-20 w-full overflow-x-auto overflow-y-auto border rounded p-2">
                        <div className="flex flex-nowrap gap-1 min-w-max">
                          {uids.slice(0, 50).map((uid, uidIndex) => (
                            <Badge
                              key={uidIndex}
                              variant="outline"
                              className="text-xs font-mono px-2 py-0.5 whitespace-nowrap flex-shrink-0"
                            >
                              {uid}
                            </Badge>
                          ))}
                          {uids.length > 50 && (
                            <Badge variant="secondary" className="text-xs whitespace-nowrap flex-shrink-0">
                              +{uids.length - 50} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </ErrorBoundary>
  )
}