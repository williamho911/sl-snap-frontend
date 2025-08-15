import React from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface DataTableProps {
  data: Record<string, any>[] | Record<string, any>
  title?: string
  maxRows?: number
}

export function DataTable({ data, title, maxRows = 10 }: DataTableProps) {
  // Convert single object to array
  const tableData = Array.isArray(data) ? data : [data]
  
  if (tableData.length === 0) {
    return null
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