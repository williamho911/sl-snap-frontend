import React, { useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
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
import { IconPlus } from '@tabler/icons-react'
import { Check, ChevronDown, ChevronUp, ArrowLeftRight, X } from 'lucide-react'
import { useCustomFieldListQuery } from '@/api/custom-field'
import { useCreateDocumentFieldMappingsMutation } from '@/api/document'
import { cn } from '@/lib/utils.ts'
import { toast } from '@/hooks/use-toast'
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
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'
import { DataTablePagination } from '@/features/app/user/components/data-table-pagination.tsx'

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
  documentId: string
  columns: ColumnDef<any>[]
  data: any[]
  totalItems: number
  pagination: { pageIndex: number; pageSize: number }
}

export interface ColumnGeneratorOptions {
  enableHiding?: boolean
  enableSorting?: boolean
  uppercase?: boolean
  cellClassName?: string
  formatValue?: (value: any) => React.ReactNode
}

export function columnGeneratorFunc(
  keys: string[],
  options?: ColumnGeneratorOptions
): ColumnDef<unknown>[] {
  return keys.map((key) => ({
    accessorKey: key,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={key.toUpperCase()} />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <div className='w-fit text-nowrap'>{row.getValue(key)}</div>
    ),
  }))
}

export function DocumentMappingTable({
  documentId,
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

  const { control, handleSubmit, getValues } = useForm<any>({})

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

  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { mutateAsync } = useCreateDocumentFieldMappingsMutation({
    onSuccess: async () => {
      await navigate({
        to: `/settings/documents`,
      })
    },
  })

  const { data: dataItems, isPending } = useCustomFieldListQuery(pagination, {
    staleTime: 0,
  })
  if (isPending) return <>loading...</>

  const triggerProcess = async () => {
    const selectedMappings = getValues()

    // Get all mapped field values (excluding null/undefined)
    const mappedFields = Object.values(selectedMappings).filter(
      (value) => value && value !== null && value !== undefined
    )

    // Check for duplicates
    const uniqueFields = new Set(mappedFields)
    if (mappedFields.length !== uniqueFields.size) {
      // Find the duplicate field
      const duplicates = mappedFields.filter(
        (field, index) => mappedFields.indexOf(field) !== index
      )
      const duplicateField = duplicates[0]

      // Find the field name from the custom field list
      const customField = dataItems?.items?.find(
        (item) => item.identifier === duplicateField
      )
      const fieldName = customField?.name || duplicateField

      toast({
        title: 'Duplicate Field Assignment',
        description: `The field "${fieldName}" is already assigned to another column. Please select a different field.`,
        variant: 'destructive',
      })
      return
    }

    const fields = columns.map((column, index) => {
      return {
        position: index,
        columnName: column,
        mappedFieldName: selectedMappings[column] ?? null,
      }
    })

    await mutateAsync({ documentId, fields })
  }

  return (
    <div className='space-y-4'>
      <Button variant='outline' className='space-x-1' onClick={triggerProcess}>
        <span>Create Field Mappings</span> <IconPlus size={18} />
      </Button>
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
                  const columnId = header.id
                  const options = dataItems?.items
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
                                  <div className='flex items-center justify-between w-full'>
                                    <span>
                                      {(() => {
                                        if (
                                          columnId === 'mappedTo' &&
                                          field.value === 'not_mapped'
                                        ) {
                                          return 'Not mapped'
                                        }
                                        // Find the display name for the selected field
                                        const selectedField = options?.find(
                                          (option) =>
                                            option.identifier === field.value
                                        )
                                        return (
                                          selectedField?.name || field.value
                                        )
                                      })()}
                                    </span>
                                    <div className='flex items-center'>
                                      <button
                                        type='button'
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          field.onChange('')
                                        }}
                                        className='mr-2 p-1 hover:bg-gray-100 rounded-sm transition-colors'
                                        title='Clear selection'
                                      >
                                        <X className='h-3 w-3 text-gray-500 hover:text-red-500' />
                                      </button>
                                      {isOpen ? (
                                        <ChevronUp className='h-4 w-4 shrink-0 opacity-50' />
                                      ) : (
                                        <ChevronDown className='h-4 w-4 shrink-0 opacity-50' />
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <span className='flex items-center text-gray-400 text-sm'>
                                      <ArrowLeftRight className='h-3 w-3 mr-2' />
                                      {placeholder}
                                    </span>
                                    {isOpen ? (
                                      <ChevronUp className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                                    ) : (
                                      <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                                    )}
                                  </>
                                )}
                              </Button>
                            </div>
                            {isOpen && (
                              <div className='absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg'>
                                <Command>
                                  <CommandList>
                                    {options?.length > 5 && (
                                      <CommandInput
                                        placeholder={`Search ${placeholder.toLowerCase()}...`}
                                      />
                                    )}
                                    <CommandEmpty>
                                      No options found.
                                    </CommandEmpty>
                                    <CommandGroup>
                                      {options?.map((option, index) => (
                                        <CommandItem
                                          key={`${option.identifier}_${columnId}_${index}`}
                                          onSelect={() => {
                                            field.onChange(option.identifier)
                                            setOpenCombobox(null)
                                          }}
                                          className='cursor-pointer'
                                        >
                                          <Check
                                            className={cn(
                                              'h-4 w-4 mr-2',
                                              field.value === option.identifier
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                          {columnId === 'mappedTo' &&
                                          option === 'not_mapped'
                                            ? 'Not mapped'
                                            : option.name}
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
