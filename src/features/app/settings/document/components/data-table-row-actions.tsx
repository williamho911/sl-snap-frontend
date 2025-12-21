import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Row } from '@tanstack/react-table'
import { IconClipboardSearch } from '@tabler/icons-react'
import { Activity, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { useDocument } from '@/features/app/settings/document/context/document-context.tsx'

interface DataTableRowActionsProps {
  row: Row<TDocumentListSchema>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const { setCurrentRow, currentRow } = useDocument()
  const navigate = useNavigate()
  const documentStatus = row.getValue('status')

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
          {documentStatus === 'pending' && (
            <>
              <DropdownMenuItem
                onClick={async () => {
                  await navigate({
                    to: `/settings/documents/${row.original.id}/classify`,
                  })
                }}
              >
                Add Classifier
                <DropdownMenuShortcut>
                  <IconClipboardSearch size={16} />
                </DropdownMenuShortcut>
              </DropdownMenuItem>
              {/* <DropdownMenuItem
                onClick={async () => {
                  await navigate({
                    to: `/settings/documents/${row.original.id}/mappings`,
                  })
                }}
              >
                Create Field Mappings
                <DropdownMenuShortcut>
                  <IconClipboardSearch size={16} />
                </DropdownMenuShortcut>
              </DropdownMenuItem> */}
            </>
          )}
          
          { (documentStatus === 'processing' || documentStatus === 'completed' ) && (
            <DropdownMenuItem
              onClick={async () => {
                await navigate({
                  to: `/settings/documents/${row.original.id}/job-results`,
                })
              }}
            >
              View Job Results
              <DropdownMenuShortcut>
                <Activity size={16} />
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
          
          {/* {documentStatus !== 'pending' && (
            <DropdownMenuItem
              onClick={async () => {
                await navigate({
                  to: `/settings/documents/${row.original.documentFieldId}/values`,
                })
              }}
            >
              View Imported Data
              <DropdownMenuShortcut>
                <IconClipboardSearch size={16} />
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )} */}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
