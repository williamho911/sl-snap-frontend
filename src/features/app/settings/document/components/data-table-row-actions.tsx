import { useNavigate } from '@tanstack/react-router'
import { Row } from '@tanstack/react-table'
import { Activity, Columns, ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'

interface DataTableRowActionsProps {
  row: Row<TDocumentListSchema>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const navigate = useNavigate()
  const documentStatus = row.getValue('status')

  // Show direct "Map Columns" button for pending status
  if (documentStatus === 'pending') {
    return (
      <Button
        variant='outline'
        size='sm'
        className='text-xs h-7 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
        onClick={async () => {
          await navigate({
            to: `/settings/documents/${row.original.id}/map-columns`,
          })
        }}
      >
        <Columns className='mr-1 h-3 w-3' />
        Map Columns
      </Button>
    )
  }

  // Show direct "Add Classifier" button for mapped status
  if (documentStatus === 'mapped') {
    return (
      <Button
        variant='outline'
        size='sm'
        className='text-xs h-7 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
        onClick={async () => {
          await navigate({
            to: `/settings/documents/${row.original.id}/classify`,
          })
        }}
      >
        <ClipboardList className='mr-1 h-3 w-3' />
        Add Classifier
      </Button>
    )
  }

  // Show direct "View Job Results" button for processing/completed status
  if (documentStatus === 'processing' || documentStatus === 'completed') {
    return (
      <Button
        variant='outline'
        size='sm'
        className='text-xs h-7 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
        onClick={async () => {
          await navigate({
            to: `/settings/documents/${row.original.id}/job-results`,
          })
        }}
      >
        <Activity className='mr-1 h-3 w-3' />
        View Results
      </Button>
    )
  }

  // Default: no actions
  return null
}
