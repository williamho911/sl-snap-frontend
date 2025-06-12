import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { documentService } from '@/api/document/document.service.ts'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import { TSubscriptionHistoryList } from '@/features/app/subscription-history/schemas/subscription-history-list.schema.ts'

export const GET_PAGINATED_DOCUMENT_QUERY_KEY = 'paginated-documents'
export const GET_DOCUMENT_MAPPINGS_QUERY_KEY = 'documents-mappings'
export const GET_PAGINATED_DOCUMENT_FIELD_VALUE_QUERY_KEY =
  'paginated-document-field-values'

export type TCreateDocumentMutationOptions = UseMutationOptions<
  void,
  TApiServiceError
>

export const useCreateDocumentMutation = (
  options?: TCreateDocumentMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: { file: File; fileId: string }): Promise<any> =>
      documentService.createDocument(payload.file, payload.fileId),
    ...options,
  })
}

export const useCreateDocumentFieldMappingsMutation = (
  options?: TCreateDocumentMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: { documentId: string; fields }): Promise<any> =>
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
    queryKey: [GET_DOCUMENT_MAPPINGS_QUERY_KEY],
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
    ],
    queryFn: () =>
      documentService.getPaginatedDocumentFieldValues(documentFieldId, {
        pageIndex,
        pageSize,
      }),
    ...options,
  })
}
