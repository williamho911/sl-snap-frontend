import { AlertTriangle } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import {
  GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY,
  GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY,
  useClassificationSchemaDeleteMutation,
} from '@/api/classification-schema'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { TClassificationSchemaListSchema } from '@/features/app/tenant-settings/classification-schemas/schemas/classification-schema-list.schema.ts'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow: TClassificationSchemaListSchema | null
}

export function ClassificationSchemaDeleteDialog({
  open,
  onOpenChange,
  currentRow,
}: Props) {
  const queryClient = useQueryClient()

  const { mutateAsync: deleteSchema, isPending } = useClassificationSchemaDeleteMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY],
      })
      await queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY],
      })
    },
  })

  const handleDelete = async () => {
    if (!currentRow) return
    
    try {
      await deleteSchema(currentRow.id)
      onOpenChange(false)
    } catch (error) {
      console.error('Error deleting classification schema:', error)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className='flex items-center gap-2'>
            <AlertTriangle className='h-5 w-5 text-red-500' />
            <AlertDialogTitle>Delete Classifier Type</AlertDialogTitle>
          </div>
          <AlertDialogDescription>
            Are you sure you want to delete the classifier type{' '}
            <span className='font-semibold'>&quot;{currentRow?.name}&quot;</span>?
            This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isPending}
            className='bg-red-600 hover:bg-red-700 focus:ring-red-600'
          >
            {isPending ? 'Deleting...' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}