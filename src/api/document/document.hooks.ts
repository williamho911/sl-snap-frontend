import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { documentService } from '@/api/document/document.service.ts'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'

export const GET_PAGINATED_DOCUMENT_QUERY_KEY = 'paginated-documents'
export const GET_DOCUMENT_MAPPINGS_QUERY_KEY = 'documents-mappings'
export const GET_PAGINATED_DOCUMENT_FIELD_VALUE_QUERY_KEY =
  'paginated-document-field-values'
export const GET_DOCUMENT_WITH_CLASSIFICATION_QUERY_KEY = 'document-with-classification'
export const GET_CLASSIFIER_JOB_RESULTS_QUERY_KEY = 'classifier-job-results'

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
      templateId?: string
      sentimentPrompt?: string
      categoryPrompt?: string
      productPrompt?: string
    }): Promise<unknown> =>
      documentService.createDocumentClassifier(
        payload.documentId,
        {
          datasetIdentifier: payload.datasetIdentifier,
          templateId: payload.templateId,
          sentimentPrompt: payload.sentimentPrompt,
          categoryPrompt: payload.categoryPrompt,
          productPrompt: payload.productPrompt,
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
