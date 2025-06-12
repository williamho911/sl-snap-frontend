import { ColumnDef } from '@tanstack/react-table'
import { cn } from '@/lib/utils.ts'
import { Badge } from '@/components/ui/badge.tsx'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { DataTableRowActions } from '@/features/app/settings/document/components/data-table-row-actions.tsx'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'
import { documentStatusTypes } from '@/features/app/user/data/data.ts'

export const columns: ColumnDef<TDocumentListSchema>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Filename' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>{row.getValue('name')}</div>
    ),
  },
  {
    accessorKey: 'mime',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Type' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>{row.getValue('mime')}</div>
    ),
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Created On' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>
        {getDate(row.getValue('createdAt'))}
      </div>
    ),
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader
        className='flex justify-center'
        column={column}
        title='Status'
      />
    ),
    cell: ({ row }) => {
      const { status } = row.original
      const badgeColor = documentStatusTypes.get(status)
      return (
        <div className='flex justify-center'>
          <Badge variant='outline' className={cn('capitalize', badgeColor)}>
            {status}
          </Badge>
        </div>
      )
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
    enableHiding: false,
    enableSorting: false,
  },
  {
    id: 'actions',
    cell: DataTableRowActions,
  },
]

const getDate = (value) => {
  const today = new Date(value)
  return today.toDateString()
}
