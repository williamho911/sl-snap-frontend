import { ColumnDef } from '@tanstack/react-table'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTableRowActions } from '@/features/app/user/components/data-table-row-actions.tsx'
import { userTypes } from '../data/data'
import { User } from '../data/schema'
import { DataTableColumnHeader } from './data-table-column-header'

export function getColumns(currentUserRole?: string): ColumnDef<User>[] {
  const cols: ColumnDef<User>[] = [
    {
      accessorKey: 'email',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Email' />
      ),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <div className='w-fit text-nowrap'>{row.getValue('email')}</div>
      ),
    },
    {
      accessorKey: 'isActive',
      header: ({ column }) => (
        <DataTableColumnHeader
          className='flex justify-center'
          column={column}
          title='Email Verified'
        />
      ),
      cell: ({ row }) => {
        const { isEmailConfirmed } = row.original
        return (
          <div className='flex justify-center'>
            {isEmailConfirmed ? (
              <Badge
                variant='outline'
                className={cn('capitalize', 'text-protective-700')}
              >
                Yes
              </Badge>
            ) : (
              <Badge
                variant='outline'
                className={cn('capitalize', 'text-destructive-700')}
              >
                No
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
    {
      accessorKey: 'role',
      header: ({ column }) => (
        <DataTableColumnHeader
          className='flex justify-center'
          column={column}
          title='Role'
        />
      ),
      cell: ({ row }) => {
        const { role } = row.original
        const userType = userTypes.find(({ value }) => value === role)

        if (!userType) {
          return null
        }

        return (
          <div className='flex gap-x-2 justify-center'>
            {userType.icon && (
              <userType.icon size={16} className='text-muted-foreground' />
            )}
            <span className='text-sm'>{userType.label}</span>
          </div>
        )
      },
      filterFn: (row, id, value) => {
        return value.includes(row.getValue(id))
      },
      enableSorting: false,
      enableHiding: false,
    },
  ]

  if (currentUserRole === 'superuser') {
    cols.push({
      accessorKey: 'isInternal',
      header: ({ column }) => (
        <DataTableColumnHeader
          className='flex justify-center'
          column={column}
          title='Internal'
        />
      ),
      cell: ({ row }) => {
        const { isInternal } = row.original
        return (
          <div className='flex justify-center'>
            {isInternal ? (
              <Badge variant='outline' className={cn('text-amber-700')}>
                Internal
              </Badge>
            ) : null}
          </div>
        )
      },
      enableSorting: false,
      enableHiding: false,
    })
  }

  cols.push({
    id: 'actions',
    cell: DataTableRowActions,
  })

  return cols
}

/** @deprecated Use getColumns(role) instead */
export const columns = getColumns()
