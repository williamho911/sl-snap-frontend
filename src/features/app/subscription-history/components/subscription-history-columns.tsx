import { ColumnDef } from '@tanstack/react-table'
import { RowActions } from '@/features/app/subscription-history/components/row-actions.tsx'
import { TSubscriptionHistoryList } from '@/features/app/subscription-history/schemas/subscription-history-list.schema.ts'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'

export const columns: ColumnDef<TSubscriptionHistoryList>[] = [
  {
    accessorKey: 'subscriptionPlan',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Plan Name' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>
        {row.getValue('subscriptionPlan')?.name}
      </div>
    ),
  },
  {
    accessorKey: 'discountPercentage',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Discount (%)' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>
        {row.getValue('discountPercentage')}
      </div>
    ),
  },
  {
    accessorKey: 'startDate',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Start Date' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>
        {getDate(row.getValue('startDate'))}
      </div>
    ),
  },
  {
    accessorKey: 'endDate',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='End Date' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>
        {getDate(row.getValue('endDate'))}
      </div>
    ),
  },
  {
    id: 'actions',
    cell: RowActions,
  },
]

const getDate = (value) => {
  const today = new Date(value)
  return today.toDateString()
}
