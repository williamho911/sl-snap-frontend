import {ColumnDef} from "@tanstack/react-table";
import {Checkbox} from "@/components/ui/checkbox";
import {cn} from "@/lib/utils.ts";
import {DataTableColumnHeader} from "@/features/app/user/components/data-table-column-header.tsx";
import {Tenant} from "@/features/app/tenant/data/schema.ts";
import {DataTableRowActions} from "@/features/app/tenant/components/data-table-row-actions.tsx";

export const columns: ColumnDef<Tenant>[] = [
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
        accessorKey: 'plan',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Plan' />
        ),
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => (
            <div className='w-fit text-nowrap'>{row.getValue('plan')}</div>
        ),
    },
    {
        accessorKey: 'subscriptionEndDate',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Plan Expiry' />
        ),
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => (
            <div className='w-fit text-nowrap'>{getDate(row.getValue('subscriptionEndDate'))}</div>
        ),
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
