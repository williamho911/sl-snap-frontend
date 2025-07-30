import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { Row } from '@tanstack/react-table'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TClassificationLabelSchema } from '@/api/classification-label/classification-label.schema'
import { useClassificationSchemaContext } from '../context/classification-schema-context'

interface DataTableRowActionsProps {
  row: Row<TClassificationLabelSchema>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const { setEditingLabel, setDeleteLabelId, setShowEditLabelDialog, setShowDeleteLabelDialog } = useClassificationSchemaContext()
  const label = row.original

  const handleEdit = () => {
    setEditingLabel(label)
    setShowEditLabelDialog(true)
  }

  const handleDelete = () => {
    setDeleteLabelId(label.id)
    setShowDeleteLabelDialog(true)
  }

  return (
    <DropdownMenu>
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
        <DropdownMenuItem onClick={handleEdit}>Edit</DropdownMenuItem>
        <DropdownMenuItem onClick={handleDelete} className='text-destructive'>
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}