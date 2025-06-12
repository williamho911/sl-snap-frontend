import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Row } from '@tanstack/react-table'
import { IconClipboardSearch } from '@tabler/icons-react'
import { Button } from '@/components/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx'
import { useCustomField } from '@/features/app/settings/custom-fields/context/custom-field-context.tsx'
import { TCustomFieldListSchema } from '@/features/app/settings/custom-fields/schemas/custom-field-list.schema.ts'

interface DataTableRowActionsProps {
  row: Row<TCustomFieldListSchema>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const { setCurrentRow, currentRow } = useCustomField()
  const navigate = useNavigate()

  const queryClient = useQueryClient()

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
          <DropdownMenuItem>
            Edit
            <DropdownMenuShortcut>
              <IconClipboardSearch size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
