import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState, useEffect, useCallback } from 'react'
import { useStore } from '@/store'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'
import {
  useClassifierJobResultsQuery,
  useInvalidRecordsQuery,
  useCancelClassifierJobMutation,
  usePauseClassifierJobMutation,
  useResumeClassifierJobMutation,
  useRetryClassifierJobMutation,
} from '@/api/dataset'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema'
import { documentService } from '@/api/dataset'
import { InvalidRecord } from '@/api/dataset/document.types'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  ArrowLeft,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Loader2,
  StopCircle,
  Ban,
  Trash2,
  Pause,
  Play,
  Database,
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { formatDistanceToNow } from 'date-fns'
import { DatasetDeleteDialog } from '@/features/app/settings/dataset/components/dataset-delete-dialog'

const FIELD_DISPLAY_LABELS: Record<string, string> = {
  uid: 'UID',
  original_post_title: 'Comment Title',
  comment_message: 'Comment Message',
  comment_date: 'Comment Date',
  brand_name: 'Brand Name(s)',
  commenter_name: 'Commenter Name',
  comment_id: 'Comment ID',
  country: 'Country',
  original_sentiment: 'Original Sentiment',
}

const getStatusIcon = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'success':
      return <CheckCircle className="w-5 h-5 text-green-600" />
    case 'failed':
    case 'error':
      return <XCircle className="w-5 h-5 text-red-600" />
    case 'revoked':
    case 'cancelled':
      return <Ban className="w-5 h-5 text-orange-600" />
    case 'paused':
      return <Pause className="w-5 h-5 text-amber-600" />
    case 'pending':
    case 'processing':
    case 'running':
      return <Clock className="w-5 h-5 text-blue-600" />
    default:
      return <AlertCircle className="w-5 h-5 text-yellow-600" />
  }
}

const getStatusVariant = (
  status: string,
): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'success':
      return 'default'
    case 'failed':
    case 'error':
      return 'destructive'
    case 'revoked':
    case 'cancelled':
      return 'outline'
    case 'pending':
    case 'processing':
    case 'running':
      return 'secondary'
    default:
      return 'outline'
  }
}

const formatDate = (dateString: string | undefined) => {
  if (!dateString) return 'N/A'
  try {
    // DB stores timestamps in UTC without timezone info.
    // Append 'Z' so the browser correctly converts to local time.
    const hasTimezone = dateString.endsWith('Z') || /[+-]\d{2}(:\d{2})?$/.test(dateString)
    const normalized = hasTimezone ? dateString : dateString + 'Z'
    const date = new Date(normalized)
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`
  } catch {
    return 'Invalid date'
  }
}

const formatRelativeTime = (dateString: string | undefined) => {
  if (!dateString) return 'N/A'
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true })
  } catch {
    return 'Invalid date'
  }
}

// Invalid Records Table Component using TanStack Table
interface InvalidRecordsTableProps {
  records: InvalidRecord[]
  total: number
  hasMore: boolean
}

function InvalidRecordsTable({
  records,
  total,
  hasMore,
}: InvalidRecordsTableProps) {
  const columns = useMemo<ColumnDef<InvalidRecord>[]>(
    () => [
      {
        accessorKey: 'row_number',
        header: 'Row',
        cell: ({ getValue }) => {
          const value = getValue() as number | null
          return (
            <span className="font-mono text-sm text-gray-600">
              {value ?? '-'}
            </span>
          )
        },
        size: 60,
      },
      {
        accessorKey: 'comment_message',
        header: 'Comment Message',
        cell: ({ getValue }) => {
          const value = getValue() as string | null
          return (
            <div className="max-w-[250px] truncate text-sm text-gray-700">
              {value || <span className="text-gray-400 italic">empty</span>}
            </div>
          )
        },
      },
      {
        accessorKey: 'comment_date',
        header: 'Date',
        cell: ({ getValue }) => {
          const value = getValue() as string | null
          return (
            <span className="text-sm text-gray-700">
              {value || <span className="text-gray-400 italic">empty</span>}
            </span>
          )
        },
        size: 120,
      },
      {
        accessorKey: 'brand_name',
        header: 'Brand',
        cell: ({ getValue }) => {
          const value = getValue() as string[] | null
          return (
            <span className="text-sm text-gray-700">
              {value?.join(', ') || (
                <span className="text-gray-400 italic">empty</span>
              )}
            </span>
          )
        },
        size: 120,
      },
      {
        accessorKey: 'error_message',
        header: 'Error',
        cell: ({ getValue }) => {
          const value = getValue() as string
          const errors = value?.split('; ').filter(Boolean) || []

          return (
            <ul className="list-disc list-inside text-xs text-amber-700 space-y-0.5">
              {errors.map((error, idx) => (
                <li key={idx}>{error}</li>
              ))}
            </ul>
          )
        },
      },
    ],
    [],
  )

  const table = useReactTable({
    data: records,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="max-h-[400px] overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 bg-gray-50 z-10">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="text-xs font-semibold text-gray-700"
                    style={{
                      width:
                        header.column.getSize() !== 150
                          ? header.column.getSize()
                          : undefined,
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-gray-50">
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-2">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-gray-500"
                >
                  No invalid records found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {hasMore && (
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
          Showing {records.length} of {total} invalid records
        </div>
      )}
    </div>
  )
}

export const Route = createFileRoute(
  '/_authenticated/settings/datasets/$documentId/job-results',
)({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
  loader: async ({ params }) => {
    const { documentId } = params
    const documentDetail = await documentService.getDocument(documentId)

    return {
      documentId,
      documentDetail,
    }
  },
  component: RouteComponent,
})

const AUTO_REFRESH_INTERVAL = 10

function RouteComponent() {
  const data: { documentId: string; documentDetail: TDocumentListSchema } =
    Route.useLoaderData()
  const navigate = useNavigate()
  const [countdown, setCountdown] = useState(AUTO_REFRESH_INTERVAL)

  const { user } = useStore()
  const isAdmin = user?.role === 'superuser' || user?.role === 'admin'

  const {
    data: jobResults,
    isLoading,
    error,
    refetch,
  } = useClassifierJobResultsQuery(data.documentId, {
    staleTime: 30000,
  })

  const cancelMutation = useCancelClassifierJobMutation()
  const pauseMutation = usePauseClassifierJobMutation()
  const resumeMutation = useResumeClassifierJobMutation()
  const retryMutation = useRetryClassifierJobMutation()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const jobStatus = jobResults?.jobResults?.status || data.documentDetail.status
  const isStillProcessing = [
    'pending',
    'processing',
    'running',
    'progress',
    'started',
  ].includes(jobStatus?.toLowerCase())
  const isCancelled = ['revoked', 'cancelled'].includes(jobStatus?.toLowerCase())

  const handleCancelJob = useCallback(() => {
    cancelMutation.mutate(data.documentId, {
      onSuccess: () => {
        refetch()
      },
    })
  }, [cancelMutation, data.documentId, refetch])

  const handlePauseJob = useCallback(() => {
    pauseMutation.mutate(data.documentId, {
      onSuccess: () => {
        refetch()
      },
    })
  }, [pauseMutation, data.documentId, refetch])

  const handleResumeJob = useCallback(() => {
    resumeMutation.mutate(data.documentId, {
      onSuccess: () => {
        refetch()
      },
    })
  }, [resumeMutation, data.documentId, refetch])

  const handleRetryJob = useCallback(() => {
    retryMutation.mutate(data.documentId, {
      onSuccess: () => {
        refetch()
      },
    })
  }, [retryMutation, data.documentId, refetch])

  const isPaused = jobStatus?.toLowerCase() === 'paused'
  const isFailed = ['failed', 'error', 'failure'].includes(jobStatus?.toLowerCase())

  // Countdown timer for auto-refresh while processing
  useEffect(() => {
    if (!isStillProcessing) return

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          refetch()
          return AUTO_REFRESH_INTERVAL
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isStillProcessing, refetch])

  // Reset countdown when status changes to processing
  useEffect(() => {
    if (isStillProcessing) {
      setCountdown(AUTO_REFRESH_INTERVAL)
    }
  }, [isStillProcessing])

  const { data: invalidRecordsData, isLoading: isLoadingInvalidRecords } =
    useInvalidRecordsQuery(data.documentId, 100, 0, {
      enabled:
        !!jobResults?.jobResults?.results?.validation_summary?.invalid_records,
    })

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center space-x-4 mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate({ to: '/settings/datasets' })}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>

        <div className="text-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600">Loading job results...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center space-x-4 mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate({ to: '/settings/datasets' })}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>

        <div className="bg-white border border-red-200 p-6">
          <div className="flex items-center text-red-700 mb-4">
            <XCircle className="w-5 h-5 mr-2" />
            <h2 className="text-lg font-semibold">Error Loading Job Results</h2>
          </div>
          <p className="text-red-600 mb-4">
            {error.message || 'Failed to load job results'}
          </p>
          <Button onClick={() => refetch()} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
      </div>
    )
  }

  const { document, classifier, jobResults: job } = jobResults || {}

  // Use job status from classifier, fallback to document status from database
  const effectiveStatus = job?.status || data.documentDetail.status

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-primary-800">
              Classification Job Results
            </h1>
            <p className="text-gray-600 mt-1">
              Document: {data.documentDetail.name}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {isStillProcessing && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePauseJob}
                disabled={pauseMutation.isPending}
              >
                {pauseMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Pause className="w-4 h-4 mr-2" />
                )}
                Pause
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={cancelMutation.isPending}
                  >
                    {cancelMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <StopCircle className="w-4 h-4 mr-2" />
                    )}
                    Cancel Job
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel Classification Job?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will stop the classification task. Any batches already processed and saved to the database will be kept, but remaining rows will not be classified.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep Running</AlertDialogCancel>
                    <AlertDialogAction onClick={handleCancelJob}>
                      Cancel Job
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
          {isPaused && (
            <Button
              variant="default"
              size="sm"
              onClick={handleResumeJob}
              disabled={resumeMutation.isPending}
            >
              {resumeMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Play className="w-4 h-4 mr-2" />
              )}
              Resume
            </Button>
          )}
          {!isStillProcessing && classifier?.datasetIdentifier && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Dataset
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate({ to: '/settings/datasets' })}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>
      </div>

      {/* Batch mode processing notice */}
      {job?.is_batch_mode && isStillProcessing && (
        <div className="bg-amber-50 border border-amber-200 px-4 py-3 rounded-md text-sm text-amber-800">
          This dataset is being processed using the Batch API. It is expected to complete within 24 hours from the time processing started.
        </div>
      )}

      {/* Paused notice */}
      {isPaused && (
        <div className="bg-amber-50 border border-amber-200 px-4 py-3 rounded-md text-sm text-amber-800">
          <div className="flex items-center gap-2">
            <Pause className="w-4 h-4 shrink-0" />
            <span className="font-medium">Classification is paused.</span>
            <span>In-flight batches have finished. Click Resume to continue.</span>
          </div>
        </div>
      )}

      {/* Cancelled notice */}
      {isCancelled && (
        <div className="bg-orange-50 border border-orange-200 px-4 py-3 rounded-md text-sm text-orange-800">
          <div className="flex items-center gap-2">
            <Ban className="w-4 h-4 shrink-0" />
            <span className="font-medium">This classification job was cancelled.</span>
          </div>
          {job?.error && (
            <p className="mt-1 ml-6 text-orange-700">{job.error}</p>
          )}
        </div>
      )}

      {/* Job Status */}
      <div className="bg-white border border-gray-200 p-6">
        <div className="flex items-center space-x-2 mb-6">
          {getStatusIcon(effectiveStatus)}
          <h2 className="text-lg font-semibold">Job Status</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="text-sm font-medium text-gray-700">
              Task Status
            </label>
            <div className="mt-1">
              {[
                'pending',
                'processing',
                'running',
                'progress',
                'started',
              ].includes(effectiveStatus?.toLowerCase()) ? (
                <div className="flex items-center space-x-2">
                  <Loader2 className="w-4 h-4 text-orange-500 animate-spin" />
                  <span className="text-sm font-semibold text-orange-600">
                    Processing...
                  </span>
                  <span className="text-xs text-gray-500">
                    (refreshing in {countdown}s)
                  </span>
                </div>
              ) : ['completed', 'success'].includes(
                  effectiveStatus?.toLowerCase(),
                ) ? (
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-semibold text-green-600">
                    Completed
                  </span>
                </div>
              ) : ['revoked', 'cancelled'].includes(
                  effectiveStatus?.toLowerCase(),
                ) ? (
                <div className="flex items-center space-x-2">
                  <Ban className="w-4 h-4 text-orange-500" />
                  <span className="text-sm font-semibold text-orange-600">
                    Cancelled
                  </span>
                </div>
              ) : effectiveStatus?.toLowerCase() === 'paused' ? (
                <div className="flex items-center space-x-2">
                  <Pause className="w-4 h-4 text-amber-500" />
                  <span className="text-sm font-semibold text-amber-600">
                    Paused
                  </span>
                </div>
              ) : ['failed', 'error', 'failure'].includes(
                  effectiveStatus?.toLowerCase(),
                ) ? (
                <div className="flex items-center space-x-2">
                  <XCircle className="w-4 h-4 text-red-500" />
                  <span className="text-sm font-semibold text-red-600">
                    Failed
                  </span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-yellow-500" />
                  <span className="text-sm font-semibold text-yellow-600">
                    Unknown
                  </span>
                </div>
              )}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Dataset Identifier
            </label>
            <p className="text-sm font-semibold text-gray-900 mt-1">
              {classifier?.datasetIdentifier || 'N/A'}
            </p>
            {classifier?.targetDatasetId && (
              <div className="flex items-center gap-1.5 mt-1.5">
                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                  <Database className="w-3 h-3 mr-1" />
                  Appended to existing dataset
                </Badge>
              </div>
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Classifier
            </label>
            <div className="text-sm font-semibold text-gray-900 mt-1">
              {classifier?.classifierTemplate ? (
                isAdmin ? (
                  <span
                    className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                    onClick={() =>
                      navigate({
                        to: `/settings/classifiers/${classifier.classifierTemplate.id}/edit`,
                      })
                    }
                  >
                    {classifier.classifierTemplate.templateName}
                  </span>
                ) : (
                  classifier.classifierTemplate.templateName
                )
              ) : (
                'N/A'
              )}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Model
            </label>
            <p className="text-sm font-semibold text-gray-900 mt-1">
              {classifier?.llmModel ? ({
                'cmrs-classifier': 'CMRS 2.5 Flash Classifier',
                'gemini/gemini-2.5-flash': 'Gemini 2.5 Flash',
                'gemini/gemini-2.5-flash-lite': 'Gemini 2.5 Flash Lite',
                'gemini/gemini-3-flash-preview': 'Gemini 3 Flash',
              } as Record<string, string>)[classifier.llmModel] || classifier.llmModel : 'N/A'}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Processing Mode
            </label>
            <p className="text-sm font-semibold text-gray-900 mt-1">
              {job?.is_batch_mode ? 'Batch API' : job?.is_batch_mode === false ? 'Real-time' : 'N/A'}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Submitted At
            </label>
            <p className="text-sm font-semibold text-gray-900 mt-1">
              {classifier?.createdAt ? formatDate(classifier.createdAt) : 'N/A'}
            </p>
          </div>
        </div>
      </div>

      {/* Error Details */}
      {job?.error && !isCancelled && (
        <div className="bg-amber-50 border border-amber-200 p-6 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center text-amber-700">
              <AlertCircle className="w-5 h-5 mr-2" />
              <h2 className="text-lg font-semibold">Classification Incomplete</h2>
            </div>
            {isFailed && (
              <Button
                variant="default"
                size="sm"
                onClick={handleRetryJob}
                disabled={retryMutation.isPending}
              >
                {retryMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Re-dispatch
              </Button>
            )}
          </div>
          <p className="text-sm text-amber-800">
            {job.error.includes('stalled')
              ? 'Classification stalled before completing all rows. You can re-dispatch to continue classifying the remaining rows from where it left off.'
              : job.error}
          </p>
        </div>
      )}

      {/* Classification Summary */}
      {job?.results && (
        <div className="bg-white border border-gray-200 p-6">
          <div className="flex items-center mb-6">
            <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
            <h2 className="text-lg font-semibold">Classification Results</h2>
          </div>
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Rows Classified
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {job.results?.total_rows_classified ?? job.results?.total_processed_rows ?? job.results?.total_rows ?? 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Batches Processed
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {job.results?.total_batches_processed ?? job.results?.batches_processed ?? 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Brand
                </label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {job.results?.brand_name || 'N/A'}
                </p>
              </div>
            </div>

            {job.results?.final_result_columns && (
              <div>
                <label className="text-sm font-medium text-gray-700 mb-3 block">
                  Classifier Columns
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {job.results.final_result_columns.map(
                    (column: string, index: number) => (
                      <div
                        key={index}
                        className="px-3 py-2 border border-gray-200 bg-gray-50 text-sm font-medium text-gray-700"
                      >
                        {column}
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}

            {data.documentDetail.columnMapping && Object.keys(data.documentDetail.columnMapping).length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-700 mb-3 block">
                  Column Mappings Used
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {Object.entries(data.documentDetail.columnMapping).map(([field, source]) => (
                    <div key={field} className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm">
                      <span className="font-medium text-gray-700 shrink-0">
                        {FIELD_DISPLAY_LABELS[field] ?? field}
                      </span>
                      <span className="text-gray-400">→</span>
                      <span className="text-gray-900 truncate" title={source ?? ''}>
                        {source ?? <span className="italic text-gray-400">unmapped</span>}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Validation Summary */}
      {job?.results?.validation_summary && (
        <div className="bg-white border border-gray-200 p-6">
          <div className="flex items-center mb-6">
            {job.results.validation_summary.invalid_records > 0 ? (
              <AlertCircle className="w-5 h-5 mr-2 text-amber-600" />
            ) : (
              <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
            )}
            <h2 className="text-lg font-semibold">Data Validation Summary</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <label className="text-sm font-medium text-gray-500">
                Total Records
              </label>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {job.results.validation_summary.total_records || 0}
              </p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <label className="text-sm font-medium text-green-700">
                Valid Records
              </label>
              <p className="text-2xl font-bold text-green-600 mt-1">
                {job.results.validation_summary.valid_records || 0}
              </p>
            </div>
            <div
              className={`p-4 rounded-lg ${job.results.validation_summary.invalid_records > 0 ? 'bg-red-50' : 'bg-gray-50'}`}
            >
              <label
                className={`text-sm font-medium ${job.results.validation_summary.invalid_records > 0 ? 'text-red-700' : 'text-gray-500'}`}
              >
                Invalid Records
              </label>
              <p
                className={`text-2xl font-bold mt-1 ${job.results.validation_summary.invalid_records > 0 ? 'text-red-600' : 'text-gray-900'}`}
              >
                {job.results.validation_summary.invalid_records || 0}
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg">
              <label className="text-sm font-medium text-blue-700">
                Validation Rate
              </label>
              <p className="text-2xl font-bold text-blue-600 mt-1">
                {job.results.validation_summary.validation_rate || '0%'}
              </p>
            </div>
          </div>

          {/* Invalid Records Table */}
          {job.results.validation_summary.invalid_records > 0 && (
            <div className="pt-4">
              {isLoadingInvalidRecords ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-6 h-6 animate-spin text-gray-400 mr-2" />
                  <span className="text-gray-600">
                    Loading invalid records...
                  </span>
                </div>
              ) : invalidRecordsData?.records &&
                invalidRecordsData.records.length > 0 ? (
                <InvalidRecordsTable
                  records={invalidRecordsData.records}
                  total={invalidRecordsData.total}
                  hasMore={invalidRecordsData.has_more}
                />
              ) : (
                <div className="text-center py-4 text-gray-500 text-sm">
                  No invalid records found
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Delete Dataset Dialog */}
      {classifier?.datasetIdentifier && (
        <DatasetDeleteDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          documentId={data.documentId}
          datasetIdentifier={classifier.datasetIdentifier}
          onSuccess={() => navigate({ to: '/settings/datasets' })}
        />
      )}
    </div>
  )
}
