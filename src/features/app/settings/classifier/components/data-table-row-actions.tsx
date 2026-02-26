import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Row } from '@tanstack/react-table'
import { Edit, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog.tsx'
import { ClassifierTemplate, useDeleteClassifierTemplateMutation, GET_CLASSIFIER_TEMPLATES_QUERY_KEY, GET_CLASSIFIER_TEMPLATE_QUERY_KEY } from '@/api/classifier-template'
import { useToast } from '@/hooks/use-toast'

interface DataTableRowActionsProps {
  row: Row<ClassifierTemplate>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const deleteTemplateMutation = useDeleteClassifierTemplateMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_CLASSIFIER_TEMPLATES_QUERY_KEY] })
      toast({
        title: 'Success',
        description: 'Classifier deleted successfully!',
        variant: 'default',
      })
      setDeleteDialogOpen(false)
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete classifier',
        variant: 'destructive',
      })
    },
  })

  const handleDelete = async () => {
    await deleteTemplateMutation.mutateAsync(row.original.id)
  }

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
        <DropdownMenuContent align='end'>
          <DropdownMenuItem
            onClick={async () => {
              // Remove the template from cache to force fresh fetch on edit page
              queryClient.removeQueries({
                queryKey: [GET_CLASSIFIER_TEMPLATE_QUERY_KEY, row.original.id]
              })
              await navigate({
                to: `/settings/classifiers/${row.original.id}/edit`,
              })
            }}
          >
            Edit Classifier
            <DropdownMenuShortcut>
              <Edit size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setDeleteDialogOpen(true)}
            className="text-red-600"
          >
            Delete Classifier
            <DropdownMenuShortcut>
              <Trash2 size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Classifier</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the classifier "{row.original.templateName}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleteTemplateMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteTemplateMutation.isPending}
            >
              {deleteTemplateMutation.isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
