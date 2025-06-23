import { ColumnDef } from '@tanstack/react-table'
import { useStore } from '@/store'
import { TCustomFieldListSchema } from '@/features/app/settings/custom-fields/schemas/custom-field-list.schema.ts'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'
import { DataTableRowActions } from './data-table-row-actions'

const baseColumns: ColumnDef<TCustomFieldListSchema>[] = [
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
]

const actionsColumn: ColumnDef<TCustomFieldListSchema> = {
  id: 'actions',
  cell: DataTableRowActions,
}

export const useCustomFieldColumns =
  (): ColumnDef<TCustomFieldListSchema>[] => {
    const { user } = useStore()

    const columns = [...baseColumns]

    // Only show actions column for superuser
    if (user?.role === 'superuser') {
      columns.push(actionsColumn)
    }

    return columns
  }

// Keep the static export for backward compatibility
export const columns: ColumnDef<TCustomFieldListSchema>[] = [
  ...baseColumns,
  actionsColumn,
]

const getDate = (value: unknown) => {
  const today = new Date(value as string)
  return today.toDateString()
}
