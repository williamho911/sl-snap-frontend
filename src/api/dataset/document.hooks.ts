import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { documentService } from '@/api/dataset/document.service.ts'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import {
  PreviewMappingRequest,
  PreviewMappingResponse,
  ConfirmMappingRequest,
  ConfirmMappingResponse,
  GetMappingResponse,
  FieldInfoResponse,
  InvalidRecordsResponse,
} from './document.types'

export const GET_PAGINATED_DOCUMENT_QUERY_KEY = 'paginated-documents'
export const GET_DOCUMENT_MAPPINGS_QUERY_KEY = 'documents-mappings'
export const GET_PAGINATED_DOCUMENT_FIELD_VALUE_QUERY_KEY =
  'paginated-document-field-values'
export const GET_DOCUMENT_WITH_CLASSIFICATION_QUERY_KEY = 'document-with-classification'
export const GET_CLASSIFIER_JOB_RESULTS_QUERY_KEY = 'classifier-job-results'
export const GET_COLUMN_MAPPING_QUERY_KEY = 'column-mapping'
export const GET_COLUMN_MAPPING_FIELD_INFO_QUERY_KEY = 'column-mapping-field-info'
export const GET_INVALID_RECORDS_QUERY_KEY = 'invalid-records'
export const GET_CLASSIFIER_DATASETS_QUERY_KEY = 'classifier-datasets'

export type TCreateDocumentMutationOptions = UseMutationOptions<
  void,
  TApiServiceError
>

export const useCreateDocumentMutation = (
  options?: TCreateDocumentMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: {
      file: File
      fileId: string
    }): Promise<unknown> =>
      documentService.createDocument(payload.file, payload.fileId),
    ...options,
  })
}

export const useCreateDocumentFieldMappingsMutation = (
  options?: TCreateDocumentMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: {
      documentId: string
      fields: Record<string, unknown>
    }): Promise<unknown> =>
      documentService.createDocumentFieldMappings(
        payload.documentId,
        payload.fields
      ),
    ...options,
  })
}

export const useDocumentListQuery = (
  { pageIndex, pageSize },
  options?: Omit<
    UseQueryOptions<RecursivePartial<TDocumentListSchema[]>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY, { pageIndex, pageSize }],
    queryFn: () =>
      documentService.getPaginatedDocuments({
        pageIndex,
        pageSize,
      }),
    ...options,
  })
}

export const useDocumentMappingsQuery = (
  documentId: string,
  options?: Omit<
    UseQueryOptions<RecursivePartial<TDocumentListSchema[]>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_DOCUMENT_MAPPINGS_QUERY_KEY, documentId],
    queryFn: () => documentService.getDocumentMappings(documentId),
    ...options,
  })
}

export const useDocumentFieldValueListQuery = (
  { pageIndex, pageSize },
  documentFieldId: string,
  options?: Omit<
    UseQueryOptions<RecursivePartial<TDocumentListSchema[]>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [
      GET_PAGINATED_DOCUMENT_FIELD_VALUE_QUERY_KEY,
      { pageIndex, pageSize },
      documentFieldId,
    ],
    queryFn: () =>
      documentService.getPaginatedDocumentFieldValues(documentFieldId, {
        pageIndex,
        pageSize,
      }),
    ...options,
  })
}

export const useUpdateDocumentClassificationSchemaMutation = (
  options?: TCreateDocumentMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: {
      documentId: string
      classificationSchemaId: string
    }): Promise<unknown> =>
      documentService.updateDocumentClassificationSchema(
        payload.documentId,
        payload.classificationSchemaId
      ),
    ...options,
  })
}

export const useDocumentWithClassificationSchemaQuery = (
  documentId: string,
  options?: Omit<
    UseQueryOptions<RecursivePartial<any>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_DOCUMENT_WITH_CLASSIFICATION_QUERY_KEY, documentId],
    queryFn: () => documentService.getDocumentWithClassificationSchema(documentId),
    ...options,
  })
}

export const useCreateDocumentClassifierMutation = (
  options?: TCreateDocumentMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: {
      documentId: string
      datasetIdentifier: string
      targetDatasetId?: string
      templateId?: string
      sentimentPrompt?: string
      categoryPrompt?: string
      productPrompt?: string
      llmModel?: string
    }): Promise<unknown> =>
      documentService.createDocumentClassifier(
        payload.documentId,
        {
          datasetIdentifier: payload.datasetIdentifier,
          targetDatasetId: payload.targetDatasetId,
          templateId: payload.templateId,
          sentimentPrompt: payload.sentimentPrompt,
          categoryPrompt: payload.categoryPrompt,
          productPrompt: payload.productPrompt,
          llmModel: payload.llmModel,
        }
      ),
    ...options,
  })
}

export const useClassifierJobResultsQuery = (
  documentId: string,
  options?: Omit<
    UseQueryOptions<any, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CLASSIFIER_JOB_RESULTS_QUERY_KEY, documentId],
    queryFn: () => documentService.getClassifierJobResults(documentId),
    ...options,
  })
}

export const useClassifierDatasetsQuery = (
  search?: string,
  options?: Omit<
    UseQueryOptions<Array<{ id: string; name: string; identifier: string }>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CLASSIFIER_DATASETS_QUERY_KEY, search],
    queryFn: () => documentService.listClassifierDatasets(search),
    ...options,
  })
}

// ============================================================================
// COLUMN MAPPING HOOKS
// ============================================================================

export const usePreviewMappingMutation = (
  options?: UseMutationOptions<PreviewMappingResponse, TApiServiceError, PreviewMappingRequest>
) => {
  return useMutation({
    mutationFn: (payload: PreviewMappingRequest) => documentService.getPreviewMapping(payload),
    ...options,
  })
}

export const useConfirmColumnMappingMutation = (
  options?: UseMutationOptions<[TApiServiceError | null, ConfirmMappingResponse | null], TApiServiceError, ConfirmMappingRequest>
) => {
  return useMutation({
    mutationFn: (payload: ConfirmMappingRequest) => documentService.confirmColumnMapping(payload),
    ...options,
  })
}

export const useColumnMappingQuery = (
  documentId: string,
  options?: Omit<
    UseQueryOptions<GetMappingResponse, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_COLUMN_MAPPING_QUERY_KEY, documentId],
    queryFn: () => documentService.getColumnMapping(documentId),
    ...options,
  })
}

export const useDeleteColumnMappingMutation = (
  options?: UseMutationOptions<[TApiServiceError | null, { success: boolean; deleted_count: number; message: string } | null], TApiServiceError, string>
) => {
  return useMutation({
    mutationFn: (documentId: string) => documentService.deleteColumnMapping(documentId),
    ...options,
  })
}

export const useColumnMappingFieldInfoQuery = (
  options?: Omit<
    UseQueryOptions<FieldInfoResponse, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_COLUMN_MAPPING_FIELD_INFO_QUERY_KEY],
    queryFn: () => documentService.getColumnMappingFieldInfo(),
    ...options,
  })
}

export const useDeleteDocumentMutation = (
  options?: UseMutationOptions<{ success: boolean; documentId: string; classifierResult?: any }, TApiServiceError, string>
) => {
  return useMutation({
    mutationFn: (documentId: string) => documentService.deleteDocument(documentId),
    ...options,
  })
}

export const useCancelClassifierJobMutation = (
  options?: UseMutationOptions<{ cancelled: boolean; message: string }, TApiServiceError, string>
) => {
  return useMutation({
    mutationFn: (documentId: string) => documentService.cancelClassifierJob(documentId),
    ...options,
  })
}

export const usePauseClassifierJobMutation = (
  options?: UseMutationOptions<{ job_id: string; status: string; message: string }, TApiServiceError, string>
) => {
  return useMutation({
    mutationFn: (documentId: string) => documentService.pauseClassifierJob(documentId),
    ...options,
  })
}

export const useResumeClassifierJobMutation = (
  options?: UseMutationOptions<{ job_id: string; status: string; message: string }, TApiServiceError, string>
) => {
  return useMutation({
    mutationFn: (documentId: string) => documentService.resumeClassifierJob(documentId),
    ...options,
  })
}

export const useRetryClassifierJobMutation = (
  options?: UseMutationOptions<{ job_id: string; status: string; message: string }, TApiServiceError, string>
) => {
  return useMutation({
    mutationFn: (documentId: string) => documentService.retryClassifierJob(documentId),
    ...options,
  })
}

export const useApproveDocumentMutation = (
  options?: UseMutationOptions<TDocumentListSchema, TApiServiceError, string>
) => {
  return useMutation({
    mutationFn: (documentId: string) => documentService.approveDocument(documentId),
    ...options,
  })
}

export const useRejectDocumentMutation = (
  options?: UseMutationOptions<TDocumentListSchema, TApiServiceError, { documentId: string; reason: string }>
) => {
  return useMutation({
    mutationFn: ({ documentId, reason }: { documentId: string; reason: string }) =>
      documentService.rejectDocument(documentId, reason),
    ...options,
  })
}

export const useInvalidRecordsQuery = (
  documentId: string,
  limit: number = 100,
  offset: number = 0,
  options?: Omit<
    UseQueryOptions<InvalidRecordsResponse, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_INVALID_RECORDS_QUERY_KEY, documentId, limit, offset],
    queryFn: () => documentService.getInvalidRecords(documentId, limit, offset),
    enabled: !!documentId,
    ...options,
  })
}
