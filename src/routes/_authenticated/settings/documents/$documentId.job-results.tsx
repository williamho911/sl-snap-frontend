import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useClassifierJobResultsQuery } from '@/api/document'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema'
import { documentService } from '@/api/document'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Clock, CheckCircle, XCircle, AlertCircle, RefreshCw } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const getStatusIcon = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'success':
      return <CheckCircle className="w-5 h-5 text-green-600" />
    case 'failed':
    case 'error':
      return <XCircle className="w-5 h-5 text-red-600" />
    case 'pending':
    case 'processing':
    case 'running':
      return <Clock className="w-5 h-5 text-blue-600" />
    default:
      return <AlertCircle className="w-5 h-5 text-yellow-600" />
  }
}

const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'success':
      return 'default'
    case 'failed':
    case 'error':
      return 'destructive'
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
    const date = new Date(dateString)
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


export const Route = createFileRoute('/_authenticated/settings/documents/$documentId/job-results')({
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

function RouteComponent() {
  const data: { documentId: string; documentDetail: TDocumentListSchema } = Route.useLoaderData()
  const router = useRouter()
  
  const { 
    data: jobResults, 
    isLoading, 
    error, 
    refetch,
    isRefetching 
  } = useClassifierJobResultsQuery(data.documentId, {
    refetchInterval: (query) => {
      // Auto-refresh every 5 seconds if job is still running
      const status = query.state.data?.jobResults?.status
      return ['pending', 'processing', 'running'].includes(status?.toLowerCase()) ? 5000 : false
    },
    staleTime: 30000, // Consider data stale after 30 seconds
  })

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" onClick={() => router.history.back()}>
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
          <Button variant="ghost" onClick={() => router.history.back()}>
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
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => router.history.back()}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <Button 
            onClick={() => refetch()} 
            variant="outline" 
            size="sm"
            disabled={isRefetching}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefetching ? 'animate-spin' : ''}`} />
            {isRefetching ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {/* Job Status */}
      <div className="bg-white border border-gray-200 p-6">
        <div className="flex items-center space-x-2 mb-6">
          {getStatusIcon(job?.status)}
          <h2 className="text-lg font-semibold">Job Status</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="text-sm font-medium text-gray-700">Task ID</label>
            <p className="text-sm font-semibold text-gray-900 mt-1 font-mono break-all">
              {classifier?.taskId || 'N/A'}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">Dataset Identifier</label>
            <p className="text-sm font-semibold text-gray-900 mt-1">
              {classifier?.datasetIdentifier || 'N/A'}
            </p>
          </div>
        </div>
      </div>

      {/* Error Details */}
      {job?.error && (
        <div className="bg-white border border-red-200 p-6">
          <div className="flex items-center text-red-700 mb-4">
            <XCircle className="w-5 h-5 mr-2" />
            <h2 className="text-lg font-semibold">Error Details</h2>
          </div>
          <pre className="bg-red-50 p-4 text-red-800 text-sm overflow-auto border border-red-100">
            {job.error}
          </pre>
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
                <label className="text-sm font-medium text-gray-700">Rows Classified</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {job.results?.total_rows_classified || 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Batches Processed</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {job.results?.total_batches_processed || 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Brand</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {job.results?.brand_name || 'N/A'}
                </p>
              </div>
            </div>

            {job.results?.final_result_columns && (
              <div>
                <label className="text-sm font-medium text-gray-700 mb-3 block">Classifier Columns</label>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {job.results.final_result_columns.map((column: string, index: number) => (
                    <div 
                      key={index} 
                      className="px-3 py-2 border border-gray-200 bg-gray-50 text-sm font-medium text-gray-700"
                    >
                      {column}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  )
}