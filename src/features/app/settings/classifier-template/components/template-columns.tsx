import { ColumnDef } from '@tanstack/react-table'
import { ClassifierTemplate } from '@/api/classifier-template'
import { DataTableRowActions } from '@/features/app/settings/classifier-template/components/data-table-row-actions.tsx'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'
import { Badge } from '@/components/ui/badge.tsx'

export const columns: ColumnDef<ClassifierTemplate>[] = [
  {
    accessorKey: 'templateName',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Template Name' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='font-medium'>{row.getValue('templateName')}</div>
    ),
  },
  {
    id: 'configuration',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Configuration' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => {
      const template = row.original
      return (
        <div className='flex gap-2 flex-wrap'>
          <Badge variant='outline' className='text-xs'>
            {template.sentimentConfig.length} Sentiments
          </Badge>
          <Badge variant='outline' className='text-xs'>
            {template.categoryConfig.length} Categories
          </Badge>
          <Badge variant='outline' className='text-xs'>
            {template.productConfig.length} Products
          </Badge>
        </div>
      )
    },
  },
  {
    accessorKey: 'isPublic',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Visibility' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => {
      const isPublic = row.getValue('isPublic')
      return (
        <Badge variant={isPublic ? 'default' : 'secondary'} className='text-xs'>
          {isPublic ? 'Public' : 'Private'}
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
      <div className='text-sm text-nowrap'>
        {getDate(row.getValue('createdAt'))}
      </div>
    ),
  },
  {
    id: 'actions',
    cell: DataTableRowActions,
  },
]

const getDate = (value: string) => {
  const date = new Date(value)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
