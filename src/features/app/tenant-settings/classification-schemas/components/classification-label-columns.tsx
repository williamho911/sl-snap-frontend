import { ColumnDef } from '@tanstack/react-table'
import { Badge } from '@/components/ui/badge'
import { TClassificationLabelSchema } from '@/api/classification-label/classification-label.schema'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'
import { DataTableRowActions } from './classification-label-row-actions'

const baseColumns: ColumnDef<TClassificationLabelSchema>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Label Name' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap font-medium'>{row.getValue('name')}</div>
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
      <div className='max-w-[300px] text-sm text-muted-foreground'>
        {row.getValue('definition')}
      </div>
    ),
  },
  {
    accessorKey: 'keywordsList',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Keywords' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => {
      const keywords = row.getValue('keywordsList') as string[]
      if (!keywords || keywords.length === 0) {
        return <span className='text-muted-foreground text-sm'>No keywords</span>
      }
      return (
        <div className='flex flex-wrap gap-1 max-w-[200px]'>
          {keywords.slice(0, 3).map((keyword, index) => (
            <Badge key={index} variant='outline' className='text-xs'>
              {keyword}
            </Badge>
          ))}
          {keywords.length > 3 && (
            <Badge variant='outline' className='text-xs'>
              +{keywords.length - 3} more
            </Badge>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => {
      const status = row.getValue('status') as boolean
      return (
        <Badge variant={status ? 'default' : 'secondary'}>
          {status ? 'Active' : 'Inactive'}
        </Badge>
      )
    },
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Created On' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap text-sm text-muted-foreground'>
        {getDate(row.getValue('createdAt'))}
      </div>
    ),
  },
]

const actionsColumn: ColumnDef<TClassificationLabelSchema> = {
  id: 'actions',
  cell: DataTableRowActions,
}

export const useClassificationLabelColumns = (): ColumnDef<TClassificationLabelSchema>[] => {
  const columns = [...baseColumns]
  columns.push(actionsColumn)
  return columns
}

export const columns: ColumnDef<TClassificationLabelSchema>[] = [
  ...baseColumns,
  actionsColumn,
]

const getDate = (value: unknown) => {
  const today = new Date(value as string)
  return today.toDateString()
}