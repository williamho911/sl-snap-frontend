import React, { useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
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
  RowData,
  SortingState,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table'
import { Check, ChevronDown, ChevronUp, ArrowLeftRight } from 'lucide-react'
import { cn } from '@/lib/utils.ts'
import { Button } from '@/components/ui/button.tsx'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx'
import { DataTablePagination } from '@/features/app/user/components/data-table-pagination.tsx'
import {DataTableColumnHeader} from "@/features/app/user/components/data-table-column-header.tsx";
import {useCustomFieldListQuery} from "@/api/custom-field";

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    className: string
  }
}

// Form values interface
interface FilterFormValues {
  filters: Record<string, string>
}

interface DataTableProps {
  columns: ColumnDef<any>[]
  data: any[]
  totalItems: number
  pagination: { pageIndex: number; pageSize: number }
}

export interface ColumnGeneratorOptions {
  enableHiding?: boolean;
  enableSorting?: boolean;
  uppercase?: boolean;
  cellClassName?: string;
  formatValue?: (value: any) => React.ReactNode;
}

export function columnGeneratorFunc(
    keys: string[],
    options?: ColumnGeneratorOptions
): ColumnDef<unknown>[] {
  return keys.map(key => ({
    accessorKey: key,
    header: ({ column }) => (
        <DataTableColumnHeader column={column} title={key.toUpperCase()} />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
        <div className="w-fit text-nowrap">{row.getValue(key)}</div>
    ),
  }));
}

export function DocumentMappingTable({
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

  const { control, handleSubmit, reset } = useForm<any>({
    defaultValues: {
      id: '',
      name: '',
    },
  })

  const table = useReactTable({
    data,
    columns: columnGeneratorFunc(columns),
    state: {
      pagination,
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
    },
    manualPagination: false,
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

  const [openCombobox, setOpenCombobox] = useState<string | null>(null)
  // Refs for click outside detection
  const comboboxRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const setComboboxRef = (columnId: string, element: HTMLDivElement | null) => {
    comboboxRefs.current[columnId] = element
  }
  const toggleCombobox = (columnId: string) => {
    setOpenCombobox(openCombobox === columnId ? null : columnId)
  }

  const { data: dataItems, isPending } = useCustomFieldListQuery(pagination, {
    staleTime: 0,
  })
  if (isPending) return <>loading...</>

  return (
    <div className='space-y-4'>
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
            {table.getHeaderGroups().map((headerGroup, index) => (
              <TableRow
                key={`${headerGroup.id}_${index}`}
                className='group/row'
              >
                {headerGroup.headers.map((header) => {
                  const columnId = header.id;
                  const options = dataItems?.items.map(c => c.name);

                  // const { data, isPending } = useCustomFieldListQuery(pagination, {
                  //   staleTime: 0,
                  // })
                  // if (isPending) return <>loading...</>

                  // const options = data?.items.map(c => c.name);
                  // const options = [
                  //   'id',
                  //   'name',
                  //   '91',
                  //   'ewqdasdasdasdsadasdsad',
                  //   'ddsadds',
                  //   'dd',
                  //   'derwerew',
                  //   'e4ree',
                  //   'fer4fs',
                  //   '3erdfs',
                  // ]
                  const placeholder = 'Select Mapping'
                  const isOpen = openCombobox === columnId
                  return (
                    <TableCell>
                      <Controller
                        name={columnId}
                        control={control}
                        render={({ field }) => (
                          <div
                            className='relative'
                            ref={(el) => setComboboxRef(columnId, el)}
                          >
                            <div className='relative w-full'>
                              <Button
                                variant='outline'
                                role='combobox'
                                aria-expanded={isOpen}
                                className='w-full justify-between'
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleCombobox(columnId)
                                }}
                              >
                                {field.value ? (
                                  <span>
                                    {columnId === 'mappedTo' &&
                                    field.value === 'not_mapped'
                                      ? 'Not mapped'
                                      : field.value}
                                  </span>
                                ) : (
                                  <span className='flex items-center text-gray-400 text-sm'>
                                    <ArrowLeftRight className='h-3 w-3 mr-2' />
                                    {placeholder}
                                  </span>
                                )}
                                {isOpen ? (
                                  <ChevronUp className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                                ) : (
                                  <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                                )}
                              </Button>
                            </div>
                            {isOpen && (
                              <div className='absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg'>
                                <Command>
                                  <CommandList>
                                    {options.length > 5 && (
                                      <CommandInput
                                        placeholder={`Search ${placeholder.toLowerCase()}...`}
                                      />
                                    )}
                                    <CommandEmpty>
                                      No options found.
                                    </CommandEmpty>
                                    <CommandGroup>
                                      {options.map((option, index) => (
                                        <CommandItem
                                          key={`${option}_${columnId}_${index}`}
                                          onSelect={() => {
                                            field.onChange(option)
                                            setOpenCombobox(null)
                                          }}
                                          className='cursor-pointer'
                                        >
                                          <Check
                                            className={cn(
                                              'h-4 w-4',
                                              field.value === option
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                          {columnId === 'mappedTo' &&
                                          option === 'not_mapped'
                                            ? 'Not mapped'
                                            : option}
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </CommandList>
                                </Command>
                              </div>
                            )}
                          </div>
                        )}
                      />
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}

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
