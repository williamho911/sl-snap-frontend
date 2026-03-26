import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ShieldX } from 'lucide-react'
import {
  GET_PAGINATED_DOCUMENT_QUERY_KEY,
  useRejectDocumentMutation,
} from '@/api/dataset'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ConfirmDialog } from '@/components/confirm-dialog.tsx'
import { toast } from 'sonner'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: string
  documentName: string
}

export function DatasetRejectDialog({
  open,
  onOpenChange,
  documentId,
  documentName,
}: Props) {
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')

  const { mutateAsync, isPending } = useRejectDocumentMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY],
      })
      toast.success('Dataset rejected')
    },
    onError: () => {
      toast.error('Failed to reject dataset')
    },
  })

  const handleReject = async () => {
    if (!reason.trim()) return
    try {
      await mutateAsync({ documentId, reason: reason.trim() })
      setReason('')
      onOpenChange(false)
    } catch {
      // Error is handled by the mutation's onError callback
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) setReason('')
        onOpenChange(isOpen)
      }}
      handleConfirm={handleReject}
      disabled={!reason.trim()}
      isLoading={isPending}
      title={
        <span className='text-destructive'>
          <ShieldX
            className='mr-1 inline-block stroke-destructive'
            size={18}
          />{' '}
          Reject Dataset
        </span>
      }
      desc={
        <div className='space-y-4'>
          <p>
            Reject <span className='font-bold'>{documentName}</span>?
            This dataset will not be available for use in Chat until approved.
          </p>

          <Label className='space-y-2'>
            <span>Reason for rejection (required)</span>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder='e.g. Classification results contain too many errors'
              rows={3}
            />
          </Label>
        </div>
      }
      confirmText='Reject'
      destructive
    />
  )
}
