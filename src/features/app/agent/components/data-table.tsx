import { useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { ChevronRight, Eye, FileText, Loader2 } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { useUIDLookupQuery } from '@/api/agent/ama.hooks'
import { MarkdownRenderer } from '@/components/ui/markdown-renderer'
import { ErrorBoundary } from '@/components/ui/error-boundary'

interface UIDTableData {
  uid: string;
  text?: string;
  comment_message?: string;
  original_post_title?: string;
  platform?: string;
  comment_date?: string;
  category_classification?: string | object;
  sentiment_classification?: string | object;
  [key: string]: any;
}

interface RelatedDataItem {
  answer: string | {
    executive_summary?: string;
    trend?: string;
    insight?: string;
    implication?: string;
    reference_snippets?: string[];
    suggested_next_questions?: string[];
    [key: string]: any;
  };
  UIDs: string[];
  datasets?: string[];
}

interface DataTableProps {
  data: Record<string, any>[] | Record<string, any>
  title?: string
  maxRows?: number
  enableUIDLookup?: boolean
  dataset?: string
}

// UID Lookup Component with real data fetching
const UIDDataTable = ({ uids, dataset }: { uids: string[], dataset: string }) => {
  const { data: uidData, isLoading, error } = useUIDLookupQuery(uids, dataset)
  
  if (isLoading) {
    return (
      <div className="text-center py-6 text-gray-500 dark:text-gray-400">
        <Loader2 className="h-6 w-6 mx-auto mb-3 animate-spin" />
        <p className="text-sm">Loading data for {uids.length} UID{uids.length !== 1 ? 's' : ''}...</p>
      </div>
    )
  }
  
  if (error) {
    return (
      <div className="text-center py-6 text-red-500 dark:text-red-400">
        <FileText className="h-8 w-8 mx-auto mb-3 opacity-50" />
        <p className="text-sm font-medium mb-2">Error Loading Data</p>
        <p className="text-xs text-red-400 dark:text-red-500 max-w-md mx-auto">
          Failed to load data for UIDs: {uids.join(', ')}
        </p>
      </div>
    )
  }
  
  if (!uidData?.success || !uidData?.data || uidData.data.length === 0) {
    return (
      <div className="text-center py-6 text-gray-500 dark:text-gray-400">
        <FileText className="h-8 w-8 mx-auto mb-3 opacity-50" />
        <p className="text-sm font-medium mb-2">No Data Found</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 max-w-md mx-auto">
          No data found for UIDs: {uids.join(', ')}
        </p>
      </div>
    )
  }
  
  // Render the actual data in a table
  const rowData = uidData.data
  const columns = Object.keys(rowData[0] || {})

  const renderCellValue = (value: any): string => {
    if (value === null || value === undefined) return ''
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value)
      } catch {
        return '[Object]'
      }
    }
    return String(value)
  }

  return (
    <ErrorBoundary level='component' name='UID data table'>
      <div className="border rounded-lg overflow-hidden">
        <div className="max-h-64 overflow-x-auto overflow-y-auto">
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column} className="px-3 py-2 font-medium text-gray-700 dark:text-gray-300 text-xs whitespace-nowrap">
                    {column.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rowData.map((row: UIDTableData, index: number) => (
                <TableRow key={index} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  {columns.map((column) => (
                    <TableCell key={column} className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap max-w-xs truncate">
                      {renderCellValue(row[column])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </ErrorBoundary>
  )
}

// Enhanced UID Content Renderer - moved outside DataTable to prevent state reset
const ExpandableUIDContent = ({ item, index, dataset }: { item: RelatedDataItem; index: number; dataset: string }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  if (!item.UIDs || item.UIDs.length === 0) return null

  const validUIDs = item.UIDs ? item.UIDs.filter(uid => uid !== null && uid !== undefined && uid.toString().trim() !== '') : []

  if (validUIDs.length === 0) return null

  // Prefer dataset from the data item (set by backend), fall back to prop
  const effectiveDataset = (item.datasets && item.datasets.length > 0) ? item.datasets[0] : dataset

  const answerText = (() => {
    let text: string
    if (typeof item.answer === 'string') {
      text = item.answer.replace(/::/g, ':')
    } else if (typeof item.answer === 'object' && item.answer !== null) {
      const answerObj = item.answer as any
      try {
        text = answerObj.executive_summary ||
               answerObj.insight ||
               answerObj.headline ||
               answerObj.summary ||
               answerObj.main_text ||
               JSON.stringify(answerObj).substring(0, 200) + '...'
      } catch {
        text = 'Analysis insight'
      }
    } else {
      text = 'Analysis insight'
    }
    // Strip chart fences — charts should not appear in the related data section
    return text.replace(/```chart[\s\S]*?```/g, '').trim() || 'Analysis insight'
  })()

  return (
    <ErrorBoundary level='component' name='Related data item'>
      <div key={index} className="border rounded-lg p-4 bg-white dark:bg-gray-900/50 shadow-sm">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <div className="text-gray-800 dark:text-gray-200 text-sm leading-relaxed italic">
              <MarkdownRenderer>
                {answerText}
              </MarkdownRenderer>
            </div>
          </div>
        </div>

        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-start h-8">
              <ChevronRight className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
              <Eye className="h-4 w-4 ml-1 mr-2" />
              <span>{isExpanded ? 'Hide' : 'Show'} Related Data</span>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-3">
              <UIDDataTable uids={validUIDs} dataset={effectiveDataset} />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </ErrorBoundary>
  )
}

export function DataTable(props: DataTableProps) {
  return (
    <ErrorBoundary level='component' name='Data table'>
      <DataTableInner {...props} />
    </ErrorBoundary>
  )
}

function DataTableInner({ data, title, maxRows = 10, enableUIDLookup = false, dataset = '' }: DataTableProps) {
  // Convert single object to array
  const tableData = Array.isArray(data) ? data : [data]
  
  if (tableData.length === 0) {
    return null
  }

  // Check if data contains UID-related items (similar to Streamlit's RelatedDataItem structure)
  const hasUIDContent = enableUIDLookup && tableData.some(item => 
    item.answer && item.UIDs && Array.isArray(item.UIDs)
  )


  // If UID content is detected and enabled, render special UID table
  if (hasUIDContent) {
    const uidItems = tableData.filter(item => 
      item.answer && item.UIDs && Array.isArray(item.UIDs)
    ) as RelatedDataItem[]

    return (
      <div className="space-y-4">
        {title && (
          <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
            <FileText className="h-4 w-4" />
            {title}
          </h4>
        )}
        <div className="space-y-4">
          {uidItems.map((item, index) => (
            <ExpandableUIDContent 
              key={`${item.UIDs?.join('-') || index}-${index}`} 
              item={item} 
              index={index} 
              dataset={dataset} 
            />
          ))}
        </div>
      </div>
    )
  }

  // Get all unique keys from the data to create columns
  const allKeys = new Set<string>()
  tableData.forEach(item => {
    if (typeof item === 'object' && item !== null) {
      Object.keys(item).forEach(key => allKeys.add(key))
    }
  })

  const columns = Array.from(allKeys)
  
  if (columns.length === 0) {
    return null
  }

  // Limit rows if specified
  const displayData = tableData.slice(0, maxRows)
  const hasMoreRows = tableData.length > maxRows

  const renderCellValue = (value: any): string => {
    if (value === null || value === undefined) return ''
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value, null, 2)
      } catch (e) {
        return '[Object]'
      }
    }
    return String(value)
  }

  return (
    <div className="space-y-2">
      {title && (
        <h4 className="text-sm font-medium text-foreground">{title}</h4>
      )}
      <div className="border rounded-lg overflow-hidden">
        <div className="max-h-96 overflow-x-auto overflow-y-auto">
          <Table className="w-max min-w-full">
            <TableHeader className="sticky top-0 bg-background z-10">
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column} className="font-medium whitespace-nowrap">
                    {column.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayData.map((row, index) => (
                <TableRow key={index}>
                  {columns.map((column) => (
                    <TableCell key={column} className="font-mono text-xs whitespace-nowrap">
                      {renderCellValue(row[column])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {hasMoreRows && (
          <div className="px-4 py-2 bg-muted text-xs text-muted-foreground border-t">
            Showing {displayData.length} of {tableData.length} rows
          </div>
        )}
      </div>
    </div>
  )
}