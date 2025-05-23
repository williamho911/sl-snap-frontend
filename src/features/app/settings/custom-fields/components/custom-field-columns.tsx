import {ColumnDef} from "@tanstack/react-table";
import {DataTableColumnHeader} from "@/features/app/user/components/data-table-column-header.tsx";
import {TCustomFieldListSchema} from "@/features/app/settings/custom-fields/schemas/custom-field-list.schema.ts";
import {DataTableRowActions} from "@/features/app/settings/custom-fields/components/data-table-row-actions.tsx";

export const columns: ColumnDef<TCustomFieldListSchema>[] = [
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
