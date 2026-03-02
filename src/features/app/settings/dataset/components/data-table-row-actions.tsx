import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Row } from '@tanstack/react-table'
import { Activity, Columns, ClipboardList, Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { documentService } from '@/api/dataset'
import { classifierApiURL } from '@/utils/env'

interface DataTableRowActionsProps {
  row: Row<TDocumentListSchema>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const navigate = useNavigate()
  const documentStatus = row.getValue('status')
  const [isDownloading, setIsDownloading] = useState(false)

  const handleDownload = async () => {
    setIsDownloading(true)
    try {
      // Step 1: Get the datasetIdentifier from the classifier record
      const jobResults = await documentService.getClassifierJobResults(row.original.id)
      const datasetIdentifier = jobResults?.classifier?.datasetIdentifier
      if (!datasetIdentifier) {
        throw new Error('Dataset identifier not found')
      }

      // Step 2: Fetch the Excel file from classifier service
      const url = classifierApiURL(
        `classifier/v1/classification/export-results/${encodeURIComponent(datasetIdentifier)}`
      ).toString()
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`Export failed: ${response.statusText}`)
      }

      // Step 3: Trigger browser download
      const blob = await response.blob()
      const blobUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = `${datasetIdentifier}-results.xlsx`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(blobUrl)
    } catch (error) {
      console.error('Download failed:', error)
    } finally {
      setIsDownloading(false)
    }
  }

  // Show direct "Map Columns" button for pending status
  if (documentStatus === 'pending') {
    return (
      <Button
        variant='outline'
        size='sm'
        className='text-xs h-7 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
        onClick={async () => {
          await navigate({
            to: `/settings/datasets/${row.original.id}/map-columns`,
          })
        }}
      >
        <Columns className='mr-1 h-3 w-3' />
        Map Columns
      </Button>
    )
  }

  // Show direct "Add Classifier" button for mapped status
  if (documentStatus === 'mapped') {
    return (
      <Button
        variant='outline'
        size='sm'
        className='text-xs h-7 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
        onClick={async () => {
          await navigate({
            to: `/settings/datasets/${row.original.id}/classify`,
          })
        }}
      >
        <ClipboardList className='mr-1 h-3 w-3' />
        Add Classifier
      </Button>
    )
  }

  // Show "View Results" for processing/completed/cancelled
  if (documentStatus === 'processing' || documentStatus === 'completed' || documentStatus === 'cancelled') {
    return (
      <div className='flex gap-1'>
        <Button
          variant='outline'
          size='sm'
          className='text-xs h-7 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
          onClick={async () => {
            await navigate({
              to: `/settings/datasets/${row.original.id}/job-results`,
            })
          }}
        >
          <Activity className='mr-1 h-3 w-3' />
          View Results
        </Button>
        {documentStatus === 'completed' && (
          <Button
            variant='outline'
            size='sm'
            className='text-xs h-7 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
            onClick={handleDownload}
            disabled={isDownloading}
          >
            {isDownloading ? (
              <Loader2 className='mr-1 h-3 w-3 animate-spin' />
            ) : (
              <Download className='mr-1 h-3 w-3' />
            )}
            Download Results
          </Button>
        )}
      </div>
    )
  }

  // Default: no actions
  return null
}
