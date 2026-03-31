import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Row } from '@tanstack/react-table'
import { Activity, Columns, ClipboardList, Download, Loader2, ShieldCheck, ShieldX, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { documentService, GET_PAGINATED_DOCUMENT_QUERY_KEY, useApproveDocumentMutation, useDeleteDocumentMutation } from '@/api/dataset'
import { classifierApiURL } from '@/utils/env'
import { DatasetRejectDialog } from './dataset-reject-dialog'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { useStore } from '@/store'

const actionButtonClass = 'text-xs h-7 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'

interface DataTableRowActionsProps {
  row: Row<TDocumentListSchema>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useStore()
  const isAdmin = user?.role === 'superuser' || user?.role === 'user_admin'
  const documentStatus = row.getValue('status')
  const [isDownloading, setIsDownloading] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const approveMutation = useApproveDocumentMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY],
      })
      toast.success('Dataset approved')
    },
    onError: () => {
      toast.error('Failed to approve dataset')
    },
  })

  const deleteMutation = useDeleteDocumentMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY],
      })
      toast.success('Dataset deleted')
      setDeleteDialogOpen(false)
    },
    onError: () => {
      toast.error('Failed to delete dataset')
    },
  })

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

  const viewResultsButton = (
    <Button
      variant='outline'
      size='sm'
      className={actionButtonClass}
      onClick={async () => {
        await navigate({
          to: `/settings/datasets/${row.original.id}/job-results`,
        })
      }}
    >
      <Activity className='mr-1 h-3 w-3' />
      View Results
    </Button>
  )

  const downloadButton = (
    <Button
      variant='outline'
      size='sm'
      className={actionButtonClass}
      onClick={handleDownload}
      disabled={isDownloading}
    >
      {isDownloading ? (
        <Loader2 className='mr-1 h-3 w-3 animate-spin' />
      ) : (
        <Download className='mr-1 h-3 w-3' />
      )}
      Download
    </Button>
  )

  const approveButton = isAdmin && (
    <Button
      variant='outline'
      size='sm'
      className='text-xs h-7 text-green-600 hover:text-green-800 hover:bg-green-50 border-green-200'
      onClick={() => approveMutation.mutate(row.original.id)}
      disabled={approveMutation.isPending}
    >
      {approveMutation.isPending ? (
        <Loader2 className='mr-1 h-3 w-3 animate-spin' />
      ) : (
        <ShieldCheck className='mr-1 h-3 w-3' />
      )}
      Approve
    </Button>
  )

  const rejectButton = isAdmin && (
    <>
      <Button
        variant='outline'
        size='sm'
        className='text-xs h-7 text-red-500 hover:text-red-700 hover:bg-red-50 border-red-200'
        onClick={() => setRejectDialogOpen(true)}
      >
        <ShieldX className='mr-1 h-3 w-3' />
        Reject
      </Button>
      <DatasetRejectDialog
        open={rejectDialogOpen}
        onOpenChange={setRejectDialogOpen}
        documentId={row.original.id}
        documentName={row.original.name}
      />
    </>
  )

  const deleteButton = isAdmin && (
    <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant='outline'
          size='sm'
          className='text-xs h-7 text-red-500 hover:text-red-700 hover:bg-red-50 border-red-200'
        >
          <Trash2 className='mr-1 h-3 w-3' />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Dataset?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete <strong>{row.original.name}</strong> and all associated data. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => deleteMutation.mutate(row.original.id)}
            className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
          >
            {deleteMutation.isPending ? (
              <Loader2 className='mr-1 h-3 w-3 animate-spin' />
            ) : null}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  // Show direct "Map Columns" button for pending status
  if (documentStatus === 'pending') {
    return (
      <div className='flex gap-1'>
        <Button
          variant='outline'
          size='sm'
          className={actionButtonClass}
          onClick={async () => {
            await navigate({
              to: `/settings/datasets/${row.original.id}/map-columns`,
            })
          }}
        >
          <Columns className='mr-1 h-3 w-3' />
          Map Columns
        </Button>
        {deleteButton}
      </div>
    )
  }

  // Show direct "Add Classifier" button for mapped status
  if (documentStatus === 'mapped') {
    return (
      <div className='flex gap-1'>
        <Button
          variant='outline'
          size='sm'
          className={actionButtonClass}
          onClick={async () => {
            await navigate({
              to: `/settings/datasets/${row.original.id}/classify`,
            })
          }}
        >
          <ClipboardList className='mr-1 h-3 w-3' />
          Add Classifier
        </Button>
        {deleteButton}
      </div>
    )
  }

  if (documentStatus === 'completed') {
    return (
      <div className='flex gap-1'>
        {viewResultsButton}
        {downloadButton}
        {approveButton}
        {rejectButton}
        {deleteButton}
      </div>
    )
  }

  if (documentStatus === 'approved') {
    return (
      <div className='flex gap-1'>
        {viewResultsButton}
        {downloadButton}
        {rejectButton}
        {deleteButton}
      </div>
    )
  }

  if (documentStatus === 'rejected') {
    return (
      <div className='flex gap-1'>
        {viewResultsButton}
        {downloadButton}
        {approveButton}
        {deleteButton}
      </div>
    )
  }

  if (documentStatus === 'processing' || documentStatus === 'cancelled') {
    return (
      <div className='flex gap-1'>
        {viewResultsButton}
        {deleteButton}
      </div>
    )
  }

  return <>{deleteButton}</>
}
