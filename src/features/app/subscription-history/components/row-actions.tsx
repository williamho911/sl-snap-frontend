import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { Row } from '@tanstack/react-table'
import { IconChartBar, IconEdit, IconEye } from '@tabler/icons-react'
import { useStore } from '@/store'
import { USER_ROLES } from '@/api/user'
import { Button } from '@/components/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx'
import { useSubscriptionHistory } from '@/features/app/subscription-history/context/subscription-history-context.tsx'
import { TSubscriptionHistoryList } from '@/features/app/subscription-history/schemas/subscription-history-list.schema.ts'

interface DataTableRowActionsProps {
  row: Row<TSubscriptionHistoryList>
}

export function RowActions({ row }: DataTableRowActionsProps) {
  const { setOpen, setCurrentRow } = useSubscriptionHistory()
  const { user } = useStore.getState()
  const isSuperuser = user?.role === USER_ROLES.superuser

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
          <DropdownMenuItem
            onClick={() => {
              setCurrentRow(row.original)
              setOpen('Detail')
            }}
          >
            Detail
            <DropdownMenuShortcut>
              <IconEye size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setCurrentRow(row.original)
              setOpen('Usage')
            }}
          >
            Usage
            <DropdownMenuShortcut>
              <IconChartBar size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          {isSuperuser && (
            <DropdownMenuItem
              onClick={() => {
                setCurrentRow(row.original)
                setOpen('Adjust')
              }}
            >
              Adjust
              <DropdownMenuShortcut>
                <IconEdit size={16} />
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
