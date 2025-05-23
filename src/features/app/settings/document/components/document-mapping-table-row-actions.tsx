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
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { useMapDocument } from '@/features/app/settings/document/context/document-map-context.tsx'

interface DataTableRowActionsProps {
  row: Row<TDocumentListSchema>
}

export function DocumentMappingTableRowActions({
  row,
}: DataTableRowActionsProps) {
  const { setCurrentRow, currentRow } = useMapDocument()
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
          <DropdownMenuItem
            onClick={async () => {
              await navigate({
                to: `/settings/documents/${row.original.id}/mappings`,
              })
            }}
          >
            Map Fields
            <DropdownMenuShortcut>
              <IconClipboardSearch size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
