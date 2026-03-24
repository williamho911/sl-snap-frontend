import React, { useMemo } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { useNavigate } from '@tanstack/react-router'
import { Ban, CircleCheckBig, ClipboardCheck, Clock, Loader2, ShieldCheck, ShieldX } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { DataTableRowActions } from '@/features/app/settings/dataset/components/data-table-row-actions.tsx'
import { DataTableColumnHeader } from '@/features/app/user/components/data-table-column-header.tsx'
import { useStore } from '@/store'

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

const baseColumns: ColumnDef<TDocumentListSchema>[] = [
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
    accessorKey: 'classifierTemplateName',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Classifier' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => {
      const templateName = row.original.classifierTemplateName
      if (!templateName) {
        return <span className='text-muted-foreground'>—</span>
      }
      return (
        <div className='w-fit text-nowrap'>
          {templateName}
        </div>
      )
    },
  },
  {
    accessorKey: 'llmModel',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Model' />
    ),
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => {
      const model = row.original.llmModel
      if (!model) {
        return <span className='text-muted-foreground'>—</span>
      }
      const displayNames: Record<string, string> = {
        'cmrs-classifier': 'CMRS 2.5 Flash Classifier',
        'gemini/gemini-2.5-flash': 'Gemini 2.5 Flash',
        'gemini/gemini-2.5-flash-lite': 'Gemini 2.5 Flash Lite',
        'gemini/gemini-3-flash-preview': 'Gemini 3 Flash',
      }
      return (
        <div className='w-fit text-nowrap text-muted-foreground text-sm'>
          {displayNames[model] || model}
        </div>
      )
    },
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

      const statusConfig: Record<string, { icon: React.ReactNode; label: string; description?: string }> = {
        pending: {
          icon: <Clock className="h-4 w-4 text-amber-500" />,
          label: 'Pending',
          description: 'Map columns to proceed',
        },
        processing: {
          icon: <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />,
          label: 'Processing',
        },
        mapped: {
          icon: <CircleCheckBig className="h-4 w-4 text-blue-600" />,
          label: 'Mapped',
          description: 'Ready for classification',
        },
        completed: {
          icon: <ClipboardCheck className="h-4 w-4 text-amber-500" />,
          label: 'Completed',
          description: 'Pending review',
        },
        approved: {
          icon: <ShieldCheck className="h-4 w-4 text-green-600" />,
          label: 'Approved',
        },
        rejected: {
          icon: <ShieldX className="h-4 w-4 text-red-500" />,
          label: 'Rejected',
          description: row.original.rejectionReason || undefined,
        },
        cancelled: {
          icon: <Ban className="h-4 w-4 text-orange-500" />,
          label: 'Cancelled',
        },
      }

      const config = statusConfig[status || '']
      if (!config) return null

      return (
        <div className='flex justify-center'>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex-shrink-0">{config.icon}</div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="font-medium">{config.label}</p>
              {config.description && (
                <p className="text-xs text-primary-foreground/70 max-w-xs">{config.description}</p>
              )}
            </TooltipContent>
          </Tooltip>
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

export function useDocumentColumns(): ColumnDef<TDocumentListSchema>[] {
  const { user } = useStore()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'superuser' || user?.role === 'admin'

  return useMemo(() => {
    if (!isAdmin) return baseColumns

    return baseColumns.map((col) => {
      if (col.accessorKey === 'classifierTemplateName') {
        return {
          ...col,
          cell: ({ row }) => {
            const templateName = row.original.classifierTemplateName
            const templateId = row.original.classifierTemplateId
            if (!templateName) {
              return <span className='text-muted-foreground'>—</span>
            }
            if (templateId) {
              return (
                <div
                  className='w-fit text-nowrap text-blue-600 hover:text-blue-800 hover:underline cursor-pointer'
                  onClick={() =>
                    navigate({
                      to: `/settings/classifiers/${templateId}/edit`,
                    })
                  }
                >
                  {templateName}
                </div>
              )
            }
            return <div className='w-fit text-nowrap'>{templateName}</div>
          },
        }
      }
      return col
    })
  }, [isAdmin, navigate])
}

// Keep static export for backward compatibility
export const columns = baseColumns

const getDate = (value) => {
  const today = new Date(value)
  return today.toDateString()
}
