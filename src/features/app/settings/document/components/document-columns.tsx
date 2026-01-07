import { ColumnDef } from '@tanstack/react-table'
import { CircleCheckBig, Clock, Loader2 } from 'lucide-react'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { DataTableRowActions } from '@/features/app/settings/document/components/data-table-row-actions.tsx'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'

// Fallback function to extract file extension from MIME type
const getFileExtensionFromMimeType = (mimeType: string): string => {
  const mimeToExtension: Record<string, string> = {
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
    'application/vnd.ms-powerpoint': 'ppt',
    'text/csv': 'csv',
    'text/plain': 'txt',
    'text/html': 'html',
    'text/xml': 'xml',
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'image/webp': 'webp',
    'application/zip': 'zip',
    'application/x-rar-compressed': 'rar',
    'application/x-7z-compressed': '7z',
    'application/json': 'json',
    'text/javascript': 'js',
    'application/javascript': 'js',
    'application/rtf': 'rtf',
    'application/xml': 'xml'
  };

  return mimeToExtension[mimeType] || 'file';
};

export const columns: ColumnDef<TDocumentListSchema>[] = [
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
    accessorKey: 'mime',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Type' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => {
      const fileType = row.original.fileType || getFileExtensionFromMimeType(row.getValue('mime'));
      return (
        <div className='w-fit text-nowrap uppercase font-medium text-muted-foreground'>
          {fileType}
        </div>
      );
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
      <div className='w-fit text-nowrap'>
        {getDate(row.getValue('createdAt'))}
      </div>
    ),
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
      const { status } = row.original
      return (
        <div className='flex justify-center'>
          {status === 'completed' && (
            <div className="flex-shrink-0" title="Completed">
              <CircleCheckBig className="h-4 w-4 text-green-600" />
            </div>
          )}
          {status === 'pending' && (
            <div className="flex-shrink-0" title="Pending - Map columns to proceed">
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
          )}
          {status === 'processing' && (
            <div className="flex-shrink-0" title="Processing">
              <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
            </div>
          )}
          {status === 'mapped' && (
            <div className="flex-shrink-0" title="Mapped - Ready for classification">
              <CircleCheckBig className="h-4 w-4 text-blue-600" />
            </div>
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
    id: 'actions',
    cell: DataTableRowActions,
  },
]

const getDate = (value) => {
  const today = new Date(value)
  return today.toDateString()
}
