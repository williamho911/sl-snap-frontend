import React, { useState, useMemo } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { ChevronRight, Eye, FileText } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'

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
  answer: string;
  UIDs: string[];
}

interface DataTableProps {
  data: Record<string, any>[] | Record<string, any>
  title?: string
  maxRows?: number
  enableUIDLookup?: boolean
}

export function DataTable({ data, title, maxRows = 10, enableUIDLookup = false }: DataTableProps) {
  // Convert single object to array
  const tableData = Array.isArray(data) ? data : [data]
  
  if (tableData.length === 0) {
    return null
  }

  // UID Lookup Component
  const UIDDataTable = ({ uids }: { uids: string[] }) => {
    return (
      <div className="text-center py-6 text-gray-500 dark:text-gray-400">
        <FileText className="h-8 w-8 mx-auto mb-3 opacity-50" />
        <p className="text-sm font-medium mb-2">UID Lookup Not Available</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 max-w-md mx-auto">
          Referenced UIDs: {uids.join(', ')}<br />
          <span className="italic">Backend UID lookup service has been disabled</span>
        </p>
      </div>
    )
  }

  // Enhanced UID Content Renderer
  const ExpandableUIDContent = ({ item, index }: { item: RelatedDataItem; index: number }) => {
    const [isExpanded, setIsExpanded] = useState(false)
    
    if (!item.UIDs || item.UIDs.length === 0) return null

    const validUIDs = item.UIDs.filter(uid => uid !== null && uid !== undefined && uid.toString().trim() !== '')
    
    if (validUIDs.length === 0) return null

    return (
      <div key={index} className="border rounded-lg p-4 bg-white dark:bg-gray-900/50 shadow-sm">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
              <span className="text-gray-500 dark:text-gray-400">Supporting Data for:</span>
            </p>
            <p className="text-gray-800 dark:text-gray-200 text-sm leading-relaxed italic">
              "{item.answer}"
            </p>
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
            {validUIDs.length} UID{validUIDs.length !== 1 ? 's' : ''}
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
              <UIDDataTable uids={validUIDs} />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    )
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
            <ExpandableUIDContent key={index} item={item} index={index} />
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
    if (typeof value === 'object') return JSON.stringify(value)
    return String(value)
  }

  return (
    <div className="space-y-2">
      {title && (
        <h4 className="text-sm font-medium text-foreground">{title}</h4>
      )}
      <div className="border rounded-lg overflow-hidden">
        <div className="max-h-96 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column} className="font-medium">
                    {column.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayData.map((row, index) => (
                <TableRow key={index}>
                  {columns.map((column) => (
                    <TableCell key={column} className="font-mono text-xs">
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