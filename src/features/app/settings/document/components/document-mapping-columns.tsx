import { ColumnDef } from '@tanstack/react-table'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { DocumentMappingTableRowActions } from '@/features/app/settings/document/components/document-mapping-table-row-actions.tsx'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'

export const columns: ColumnDef<TDocumentListSchema>[] = [
  {
    accessorKey: 'id',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='ID' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>{row.getValue('id')}</div>
    ),
  },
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
    id: 'actions',
    cell: DocumentMappingTableRowActions,
  },
]

const getDate = (value) => {
  const today = new Date(value)
  return today.toDateString()
}
