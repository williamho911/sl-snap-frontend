import { ColumnDef } from '@tanstack/react-table'
import { cn } from '@/lib/utils.ts'
import { Checkbox } from '@/components/ui/checkbox'
import {TSubscriptionPlan} from "@/api/subscription";
import {DataTableColumnHeader} from "@/features/app/user/components/data-table-column-header.tsx";
import {DataTableRowActions} from "@/features/app/subscription-plan/components/data-table-row-actions.tsx";

export const columns: ColumnDef<TSubscriptionPlan>[] = [
    {
        id: 'select',
        header: ({ table }) => (
            <Checkbox
                checked={
                    table.getIsAllPageRowsSelected() ||
                    (table.getIsSomePageRowsSelected() && 'indeterminate')
                }
                onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                aria-label='Select all'
                className='translate-y-[2px]'
            />
        ),
        meta: {
            className: cn(
                'sticky md:table-cell left-0 z-10 rounded-tl',
                'bg-background transition-colors duration-200 group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted'
            ),
        },
        cell: ({ row }) => (
            <Checkbox
                checked={row.getIsSelected()}
                onCheckedChange={(value) => row.toggleSelected(!!value)}
                aria-label='Select row'
                className='translate-y-[2px]'
            />
        ),
        enableSorting: false,
        enableHiding: false,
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
        accessorKey: 'duration',
        header: ({ column }) => (
            <DataTableColumnHeader className='flex justify-center' column={column} title='Plan Duration' />
        ),
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => {
            return (
                <div className='flex justify-center'>
                    {row.getValue('duration')}{' '}Months
                </div>
            )
        }
    },
    {
        accessorKey: 'maxUsers',
        header: ({ column }) => (
            <DataTableColumnHeader className='flex justify-center' column={column} title='Max User' />
        ),
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => {
            return (
                <div className='flex justify-center'>
                    {row.getValue('maxUsers')}
                </div>
            )
        }
    },
    {
        accessorKey: 'maxAdmins',
        header: ({ column }) => (
            <DataTableColumnHeader className='flex justify-center' column={column} title='Max Admin' />
        ),
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => {
            return (
                <div className='flex justify-center'>
                    {row.getValue('maxAdmins')}
                </div>
            )
        }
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
