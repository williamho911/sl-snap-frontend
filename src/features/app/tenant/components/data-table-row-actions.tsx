import { useState } from 'react'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Row } from '@tanstack/react-table'
import { IconClockEdit, IconTrash } from '@tabler/icons-react'
import { IconClipboardSearch } from '@tabler/icons-react'
import {
  GET_TENANT_LIST_QUERY_KEY,
  useStartStopTenantMutation,
  useTenantDeletionMutation,
} from '@/api/tenant'
import { Button } from '@/components/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx'
import { useTenants } from '@/features/app/tenant/context/tenants-context.tsx'
import { TenantListItem } from '@/features/app/tenant/data/schema.ts'

interface DataTableRowActionsProps {
  row: Row<TenantListItem>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const { setOpen, setCurrentRow, currentRow } = useTenants()
  const navigate = useNavigate()

  const queryClient = useQueryClient()
  const tenantStatusLabel = row.original.isActive ? 'Stop' : 'Start'

  const { mutateAsync } = useStartStopTenantMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_TENANT_LIST_QUERY_KEY],
      })
    },
  })

  const startStopTenant = async (tenantId) => {
    await mutateAsync(tenantId)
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
            onClick={() => {
              setCurrentRow(row.original)
              setOpen('delete')
            }}
            className='!text-red-500'
          >
            Delete
            <DropdownMenuShortcut>
              <IconTrash size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {/*{row.original?.status !== 'Active' && (*/}
          <DropdownMenuItem
            onClick={async () => {
              await startStopTenant(row.original.id)
            }}
          >
            {tenantStatusLabel}
            <DropdownMenuShortcut>
              <IconClockEdit size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              setCurrentRow(row.original)
              setOpen('renew')
            }}
          >
            Renew Subscription
            <DropdownMenuShortcut>
              <IconClockEdit size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          {/*)}*/}
          <DropdownMenuItem
            onClick={async () => {
              await navigate({
                to: `/subscriptions/${row.original.id}/history`,
              })
            }}
          >
            Subscription History
            <DropdownMenuShortcut>
              <IconClipboardSearch size={16} />
            </DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
