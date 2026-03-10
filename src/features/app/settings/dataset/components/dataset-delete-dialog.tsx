import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { IconAlertTriangle } from '@tabler/icons-react'
import {
  GET_PAGINATED_DOCUMENT_QUERY_KEY,
  useDeleteDocumentMutation,
} from '@/api/dataset'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfirmDialog } from '@/components/confirm-dialog.tsx'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: string
  datasetIdentifier: string
  onSuccess?: () => void
}

export function DatasetDeleteDialog({
  open,
  onOpenChange,
  documentId,
  datasetIdentifier,
  onSuccess,
}: Props) {
  const queryClient = useQueryClient()
  const [value, setValue] = useState('')

  const { mutateAsync, isPending } = useDeleteDocumentMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY],
      })
      onSuccess?.()
    },
  })

  const handleDelete = async () => {
    if (value.trim() !== datasetIdentifier) return
    await mutateAsync(documentId)
    onOpenChange(false)
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) setValue('')
        onOpenChange(isOpen)
      }}
      handleConfirm={handleDelete}
      disabled={value.trim() !== datasetIdentifier}
      isLoading={isPending}
      title={
        <span className='text-destructive'>
          <IconAlertTriangle
            className='mr-1 inline-block stroke-destructive'
            size={18}
          />{' '}
          Delete Dataset
        </span>
      }
      desc={
        <div className='space-y-4'>
          <p className='mb-2'>
            Are you sure you want to delete{' '}
            <span className='font-bold'>{datasetIdentifier}</span>?
            <br />
            This will permanently remove the dataset, all classified comments,
            and search index data. This cannot be undone.
          </p>

          <Label className='my-2'>
            Type the dataset identifier to confirm:
            <Input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={datasetIdentifier}
            />
          </Label>

          <Alert variant='destructive'>
            <AlertTitle>Warning!</AlertTitle>
            <AlertDescription>
              This operation cannot be rolled back. All comments and indexed data
              for this dataset will be permanently deleted.
            </AlertDescription>
          </Alert>
        </div>
      }
      confirmText='Delete'
      destructive
    />
  )
}
