import { ColumnDef } from '@tanstack/react-table'
import { DataTableRowActions } from '@/features/app/settings/custom-fields/components/data-table-row-actions.tsx'
import { TCustomFieldListSchema } from '@/features/app/settings/custom-fields/schemas/custom-field-list.schema.ts'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'

export const columns: ColumnDef<TCustomFieldListSchema>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Field Name' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>{row.getValue('name')}</div>
    ),
  },
  {
    accessorKey: 'description',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Field Description' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>{row.getValue('description')}</div>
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
  // {
  //     id: 'actions',
  //     cell: DataTableRowActions,
  // },
]

const getDate = (value) => {
  const today = new Date(value)
  return today.toDateString()
}
