import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Row } from '@tanstack/react-table'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import {
  IconColumns,
  IconClipboardList,
  IconChartBar,
  IconDownload,
  IconShieldCheck,
  IconShieldX,
  IconTrash,
  IconLoader,
} from '@tabler/icons-react'
import { Button } from '@/components/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import {
  documentService,
  GET_PAGINATED_DOCUMENT_QUERY_KEY,
  useApproveDocumentMutation,
  useDeleteDocumentMutation,
} from '@/api/dataset'
import { classifierApiURL } from '@/utils/env'
import { DatasetDeleteDialog } from './dataset-delete-dialog'
import { DatasetRejectDialog } from './dataset-reject-dialog'
import { toast } from 'sonner'
import { useStore } from '@/store'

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
  const [datasetIdentifier, setDatasetIdentifier] = useState<string | null>(null)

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
    },
    onError: () => {
      toast.error('Failed to delete dataset')
    },
  })

  const hasClassifier = !['pending', 'mapped'].includes(
    documentStatus as string,
  )

  const handleOpenDelete = async () => {
    if (hasClassifier) {
      try {
        const jobResults = await documentService.getClassifierJobResults(
          row.original.id,
        )
        setDatasetIdentifier(
          jobResults?.classifier?.datasetIdentifier || null,
        )
      } catch {
        setDatasetIdentifier(null)
      }
    }
    setDeleteDialogOpen(true)
  }

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(row.original.id)
    setDeleteDialogOpen(false)
  }

  const handleDownload = async () => {
    setIsDownloading(true)
    try {
      const jobResults = await documentService.getClassifierJobResults(
        row.original.id,
      )
      const datasetIdentifier = jobResults?.classifier?.datasetIdentifier
      if (!datasetIdentifier) {
        throw new Error('Dataset identifier not found')
      }

      const url = classifierApiURL(
        `classifier/v1/classification/export-results/${encodeURIComponent(datasetIdentifier)}`,
      ).toString()
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`Export failed: ${response.statusText}`)
      }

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

  const showViewResults = [
    'processing',
    'cancelled',
    'completed',
    'approved',
    'rejected',
  ].includes(documentStatus as string)
  const showDownload = ['completed', 'approved', 'rejected'].includes(
    documentStatus as string,
  )
  const showApprove =
    isAdmin &&
    ['completed', 'rejected'].includes(documentStatus as string)
  const showReject =
    isAdmin &&
    ['completed', 'approved'].includes(documentStatus as string)
  const showMapColumns = documentStatus === 'pending'
  const showAddClassifier = documentStatus === 'mapped'
  const showDelete = isAdmin

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant='ghost'
            className='flex h-8 w-8 p-0 data-[state=open]:bg-muted'
          >
            <DotsHorizontalIcon className='h-4 w-4' />
            <span className='sr-only'>Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-[160px]'>
          {showMapColumns && (
            <DropdownMenuItem
              onClick={() =>
                navigate({
                  to: `/settings/datasets/${row.original.id}/map-columns`,
                })
              }
            >
              Map Columns
              <DropdownMenuShortcut>
                <IconColumns size={16} />
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
          {showAddClassifier && (
            <DropdownMenuItem
              onClick={() =>
                navigate({
                  to: `/settings/datasets/${row.original.id}/classify`,
                })
              }
            >
              Add Classifier
              <DropdownMenuShortcut>
                <IconClipboardList size={16} />
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
          {showViewResults && (
            <DropdownMenuItem
              onClick={() =>
                navigate({
                  to: `/settings/datasets/${row.original.id}/job-results`,
                })
              }
            >
              View Results
              <DropdownMenuShortcut>
                <IconChartBar size={16} />
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
          {showDownload && (
            <DropdownMenuItem
              onClick={handleDownload}
              disabled={isDownloading}
            >
              {isDownloading ? 'Downloading...' : 'Download'}
              <DropdownMenuShortcut>
                {isDownloading ? (
                  <IconLoader size={16} className='animate-spin' />
                ) : (
                  <IconDownload size={16} />
                )}
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
          {showApprove && (
            <DropdownMenuItem
              onClick={() => approveMutation.mutate(row.original.id)}
              disabled={approveMutation.isPending}
              className='text-green-600'
            >
              Approve
              <DropdownMenuShortcut>
                <IconShieldCheck size={16} />
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
          {showReject && (
            <DropdownMenuItem
              onClick={() => setRejectDialogOpen(true)}
              className='!text-red-500'
            >
              Reject
              <DropdownMenuShortcut>
                <IconShieldX size={16} />
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
          {showDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleOpenDelete}
                className='!text-red-500'
              >
                Delete
                <DropdownMenuShortcut>
                  <IconTrash size={16} />
                </DropdownMenuShortcut>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <DatasetRejectDialog
        open={rejectDialogOpen}
        onOpenChange={setRejectDialogOpen}
        documentId={row.original.id}
        documentName={row.original.name}
      />

      {datasetIdentifier ? (
        <DatasetDeleteDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          documentId={row.original.id}
          datasetIdentifier={datasetIdentifier}
          onSuccess={() => setDeleteDialogOpen(false)}
        />
      ) : (
        <ConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title='Delete Dataset?'
          desc={
            <>
              This will permanently delete{' '}
              <strong>{row.original.name}</strong> and all associated data.
              This action cannot be undone.
            </>
          }
          confirmText='Delete'
          destructive
          isLoading={deleteMutation.isPending}
          handleConfirm={handleDelete}
        />
      )}
    </>
  )
}
