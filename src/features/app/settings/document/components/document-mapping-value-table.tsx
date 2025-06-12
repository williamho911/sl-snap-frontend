import React, { useState } from 'react'
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx'
import { ColumnGeneratorOptions } from '@/features/app/settings/document/components/document-mapping-table.tsx'
import ValidationSummary from '@/features/app/settings/document/components/document-validation-summary.tsx'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'
import { DataTablePagination } from '@/features/app/user/components/data-table-pagination.tsx'

interface DataTableProps {
  documentDetail: any
  documentFieldId: string
  columns: ColumnDef<any>[]
  data: any[]
  totalItems: number
  pagination: { pageIndex: number; pageSize: number }
}

export function columnGeneratorFunc(
  keys: string[],
  options?: ColumnGeneratorOptions
): ColumnDef<unknown>[] {
  return keys.map((key, index) => {
    const accessorKey = `documentFieldValue`

    return {
      accessorKey: `${accessorKey}`,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={key.toUpperCase()} />
      ),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => {
        const value = row.getValue('documentFieldValue')?.[key]
        return (
          <div className='w-fit text-nowrap'>
            {value != null ? String(value) : '-'}
          </div>
        )
      },
    }
  })
}

export function DocumentMappingValueTable({
  documentDetail,
  columns,
  data,
  totalItems,
  pagination = {
    pageIndex: 1,
    pageSize: 20,
  },
  setPagination,
}: DataTableProps) {
  const [rowSelection, setRowSelection] = useState({})
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [sorting, setSorting] = useState<SortingState>([])

  const table = useReactTable({
    data,
    columns: columnGeneratorFunc(
      documentDetail?.fields?.map((c) => c.mappedFieldName) || []
    ),
    state: {
      pagination,
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
    },
    manualPagination: true,
    rowCount: totalItems,
    onPaginationChange: setPagination,
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  const validationData = {
    totalRecords: totalItems,
    validRecords: 85,
    invalidRecords: 10,
    skippedRecords: 0,
    issues: [
      {
        type: 'Missing values',
        rows: [3, 17, 42],
        severity: 'error' as const,
      },
    ],
  }

  return (
    <div className='space-y-4'>
      <ValidationSummary
        totalRecords={documentDetail.total}
        validRecords={documentDetail.validCount}
        invalidRecords={documentDetail.inValidCount}
        skippedRecords={0}
        issues={validationData.issues}
      />
      <div className='rounded-md border'>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className='group/row'>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className={header.column.columnDef.meta?.className ?? ''}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.columnDef.meta?.className ?? ''}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center'
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} />
    </div>
  )
}
