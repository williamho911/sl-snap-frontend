import { ColumnDef } from '@tanstack/react-table'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { useStore } from '@/store'
import { TClassificationSchemaListSchema } from '@/features/app/tenant-settings/classification-schemas/schemas/classification-schema-list.schema.ts'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'
import { DataTableRowActions } from './data-table-row-actions'

const baseColumns: ColumnDef<TClassificationSchemaListSchema>[] = [
  {
    accessorKey: 'abbreviation',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Code' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap font-mono text-sm bg-slate-100 px-2 py-1 rounded'>
        {row.getValue('abbreviation')}
      </div>
    ),
  },
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Name' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>{row.getValue('name')}</div>
    ),
  },
  {
    accessorKey: 'definition',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Definition' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit max-w-[300px] truncate'>{row.getValue('definition')}</div>
    ),
  },
  {
    accessorKey: 'examples',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Examples' />
    ),
    enableHiding: true,
    enableSorting: false,
    cell: ({ row }) => {
      const examples = row.getValue('examples') as string | undefined
      return (
        <div className='w-fit max-w-[200px] truncate text-sm text-muted-foreground'>
          {examples || '-'}
        </div>
      )
    },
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
      const status = row.getValue('status') as boolean
      return (
        <div className='flex justify-center'>
          {status ? (
            <Badge
              variant='outline'
              className={cn('capitalize', 'text-green-700 border-green-200 bg-green-50')}
            >
              Active
            </Badge>
          ) : (
            <Badge
              variant='outline'
              className={cn('capitalize', 'text-red-700 border-red-200 bg-red-50')}
            >
              Inactive
            </Badge>
          )}
        </div>
      )
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
    enableHiding: false,
    enableSorting: false,
  },
]

const actionsColumn: ColumnDef<TClassificationSchemaListSchema> = {
  id: 'actions',
  cell: DataTableRowActions,
}

export const useClassificationSchemaColumns =
  (): ColumnDef<TClassificationSchemaListSchema>[] => {
    const { user } = useStore()

    const columns = [...baseColumns]

    // Show actions column for all users (adjust permissions as needed)
    columns.push(actionsColumn)

    return columns
  }

// Keep the static export for backward compatibility
export const columns: ColumnDef<TClassificationSchemaListSchema>[] = [
  ...baseColumns,
  actionsColumn,
]