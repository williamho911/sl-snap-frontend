import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, useMemo, useEffect } from 'react'
import { documentService } from '@/api/dataset'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'
import {
  usePreviewMappingMutation,
  useConfirmColumnMappingMutation,
  GET_PAGINATED_DOCUMENT_QUERY_KEY,
} from '@/api/dataset'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema'
import { useToast } from '@/hooks/use-toast'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import {
  PreviewMappingResponse,
  AutoMapping,
  FieldInfo,
} from '@/api/dataset/document.types'

const getFileExtensionFromMimeType = (mimeType: string): string => {
  const mimeToExtension: Record<string, string> = {
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-excel': 'xls',
    'text/csv': 'csv',
  }
  return mimeToExtension[mimeType] || mimeType.split('/')[1] || mimeType
}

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

export const Route = createFileRoute(
  '/_authenticated/settings/datasets/$documentId/map-columns',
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

function RouteComponent() {
  const data: { documentId: string; documentDetail: TDocumentListSchema } =
    Route.useLoaderData()
  const router = useRouter()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const [previewData, setPreviewData] = useState<PreviewMappingResponse | null>(
    null,
  )
  const [columnMappings, setColumnMappings] = useState<
    Record<string, string | null>
  >({})
  const [isLoadingPreview, setIsLoadingPreview] = useState(true)

  const previewMutation = usePreviewMappingMutation({
    onSuccess: (response) => {
      setPreviewData(response)
      const initialMappings: Record<string, string | null> = {}
      const allFields = [
        ...(response.required_fields || []),
        ...(response.optional_fields || []),
      ]
      allFields.forEach((field) => {
        const autoMapping = response.auto_mappings?.[field.name]
        initialMappings[field.name] = autoMapping?.source_column || null
      })
      setColumnMappings(initialMappings)
      setIsLoadingPreview(false)
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to load file preview',
        variant: 'destructive',
      })
      setIsLoadingPreview(false)
    },
  })

  const confirmMutation = useConfirmColumnMappingMutation({
    onSuccess: (result) => {
      const { error, data: response } = result
      if (error) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to save column mapping',
          variant: 'destructive',
        })
        return
      }
      if (response && response.success) {
        queryClient.invalidateQueries({
          queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY],
        })
        toast({
          title: 'Success',
          description: response.message || 'Column mapping saved!',
          variant: 'default',
        })
        if (response.can_proceed_to_classifier) {
          router.navigate({
            to: `/settings/datasets/${data.documentId}/classify`,
          })
        }
      } else if (response) {
        toast({
          title: 'Validation Failed',
          description: response.message || 'Missing required fields',
          variant: 'destructive',
        })
      }
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save column mapping',
        variant: 'destructive',
      })
    },
  })

  useEffect(() => {
    if (data.documentDetail?.key) {
      previewMutation.mutate({
        s3_key: data.documentDetail.key,
        preview_rows: 100,
        document_id: data.documentId,
      })
    }
  }, [data.documentDetail?.key, data.documentId])

  const handleMappingChange = (
    fieldName: string,
    sourceColumn: string | null,
  ) => {
    setColumnMappings((prev) => ({
      ...prev,
      [fieldName]: sourceColumn === 'none' ? null : sourceColumn,
    }))
  }

  const handleResetToAuto = () => {
    if (!previewData) return
    const autoMappings: Record<string, string | null> = {}
    const allFields = [
      ...(previewData.required_fields || []),
      ...(previewData.optional_fields || []),
    ]
    allFields.forEach((field) => {
      autoMappings[field.name] =
        previewData.auto_mappings?.[field.name]?.source_column || null
    })
    setColumnMappings(autoMappings)
    toast({
      title: 'Reset',
      description: 'Mappings reset to auto-detected values',
    })
  }

  const validationStatus = useMemo(() => {
    if (!previewData)
      return { isValid: false, missingRequired: [], mappedRequired: [] }
    const missingRequired: string[] = []
    const mappedRequired: string[] = []
    previewData.required_fields?.forEach((field) => {
      if (columnMappings[field.name]) mappedRequired.push(field.name)
      else missingRequired.push(field.name)
    })
    return {
      isValid: missingRequired.length === 0,
      missingRequired,
      mappedRequired,
    }
  }, [previewData, columnMappings])

  const handleConfirm = () => {
    if (!previewData || !validationStatus.isValid) return
    confirmMutation.mutate({
      document_id: data.documentId,
      s3_key: data.documentDetail.key,
      filename: data.documentDetail.name,
      column_mapping: columnMappings,
    })
  }

  if (isLoadingPreview) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        <span className="ml-3 text-gray-600">Loading file preview...</span>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary-800">
            Map Columns
          </h1>
          <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" />
              {data.documentDetail.name}
            </span>
            <span className="text-gray-300">|</span>
            <span className="uppercase">
              {getFileExtensionFromMimeType(data.documentDetail.mime)}
            </span>
            {previewData?.file_info && (
              <>
                <span className="text-gray-300">|</span>
                <span>
                  {previewData.file_info.total_rows.toLocaleString()} rows
                </span>
                <span className="text-gray-300">|</span>
                <span>{previewData.file_info.total_columns} columns</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.history.back()}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleConfirm}
            disabled={!validationStatus.isValid || confirmMutation.isPending}
          >
            {confirmMutation.isPending && (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            )}
            Confirm & Continue
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

      {/* Validation Status Bar */}
      <div
        className={`rounded-lg px-4 py-2.5 flex items-center justify-between ${
          validationStatus.isValid
            ? 'bg-green-50 border border-green-200'
            : 'bg-amber-50 border border-amber-200'
        }`}
      >
        <div className="flex items-center gap-2">
          {validationStatus.isValid ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span className="text-sm text-green-700 font-medium">
                All required fields are mapped
              </span>
            </>
          ) : (
            <>
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span className="text-sm text-amber-700 font-medium">
                Missing: {validationStatus.missingRequired.join(', ')}
              </span>
            </>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleResetToAuto}
          className="h-7 text-xs"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Reset to Auto
        </Button>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Column Mapping - Left Side */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border">
          <div className="px-4 py-3 border-b bg-gray-50/50">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-700">
                Field Mappings
              </h3>
              <span className="text-xs text-gray-400">
                {Object.values(columnMappings).filter(Boolean).length} of{' '}
                {Object.keys(columnMappings).length} mapped
              </span>
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto scrollbar-slim m-4">
            {/* Required Fields */}
            {previewData?.required_fields &&
              previewData.required_fields.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      Required
                    </span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>
                  <div className="space-y-1">
                    {previewData.required_fields.map((field) => (
                      <FieldMappingRow
                        key={field.name}
                        field={field}
                        sourceColumns={previewData.source_columns}
                        selectedColumn={columnMappings[field.name]}
                        autoMapping={previewData.auto_mappings?.[field.name]}
                        onMappingChange={(col) =>
                          handleMappingChange(field.name, col)
                        }
                        required
                      />
                    ))}
                  </div>
                </div>
              )}

            {/* Optional Fields */}
            {previewData?.optional_fields &&
              previewData.optional_fields.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                      Optional
                    </span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>
                  <div className="space-y-1">
                    {previewData.optional_fields.map((field) => (
                      <FieldMappingRow
                        key={field.name}
                        field={field}
                        sourceColumns={previewData.source_columns}
                        selectedColumn={columnMappings[field.name]}
                        autoMapping={previewData.auto_mappings?.[field.name]}
                        onMappingChange={(col) =>
                          handleMappingChange(field.name, col)
                        }
                      />
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>

        {/* Preview Table - Right Side */}
        <div className="lg:col-span-3 bg-white rounded-lg shadow-sm border overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b bg-gray-50/50 flex-shrink-0">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-700">
                Data Preview
              </h3>
              <span className="text-xs text-gray-400">
                {previewData?.preview_data?.length || 0} rows,{' '}
                {previewData?.source_columns?.length || 0} columns
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0 max-h-[420px] overflow-x-auto overflow-y-auto scrollbar-slim">
            <Table className="w-max min-w-full">
              <TableHeader className="sticky top-0 bg-gray-50 z-10">
                <TableRow>
                  {previewData?.source_columns?.map((col) => (
                    <TableHead
                      key={col}
                      className="whitespace-nowrap text-xs font-semibold py-2 px-3"
                    >
                      {col}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewData?.preview_data?.map((row, rowIndex) => (
                  <TableRow key={rowIndex}>
                    {previewData.source_columns.map((col) => (
                      <TableCell
                        key={col}
                        className="whitespace-nowrap text-xs py-2 px-3 text-gray-600 max-w-[180px] truncate"
                      >
                        {row[col] || <span className="text-gray-300">-</span>}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  )
}

// Field Mapping Row Component
interface FieldMappingRowProps {
  field: FieldInfo
  sourceColumns: string[]
  selectedColumn: string | null | undefined
  autoMapping: AutoMapping | undefined
  onMappingChange: (column: string | null) => void
  required?: boolean
}

function FieldMappingRow({
  field,
  sourceColumns,
  selectedColumn,
  autoMapping,
  onMappingChange,
  required,
}: FieldMappingRowProps) {
  const isMapped = !!selectedColumn

  return (
    <div className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-gray-50 transition-colors">
      {/* Field name */}
      <div className="flex-1 min-w-0">
        <span className="text-sm text-gray-700">
          {FIELD_DISPLAY_LABELS[field.name] ?? field.name}
        </span>
        {required && <span className="text-red-500 text-xs ml-1">*</span>}
      </div>

      {/* Arrow */}
      <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 text-gray-300" />

      {/* Select dropdown */}
      <Select
        value={selectedColumn || 'none'}
        onValueChange={(v) => onMappingChange(v === 'none' ? null : v)}
      >
        <SelectTrigger className="w-[150px] h-8 text-sm">
          <SelectValue placeholder="Select..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">
            <span className="text-gray-400">Not mapped</span>
          </SelectItem>
          {sourceColumns.map((col) => (
            <SelectItem key={col} value={col}>
              {col}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
