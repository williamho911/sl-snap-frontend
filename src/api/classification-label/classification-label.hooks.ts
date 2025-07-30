import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { classificationLabelService } from './classification-label.service'
import {
  TClassificationLabelCreateRequestPayload,
  TClassificationLabelUpdateRequestPayload,
} from './classification-label.types'
import { TClassificationLabel } from '@/features/app/tenant-settings/classification-schemas/schemas/classification-label.schema'

export const GET_SCHEMA_LABELS_QUERY_KEY = 'schema-labels'
export const GET_LABEL_BY_ID_QUERY_KEY = 'label-by-id'

export type TClassificationLabelMutationOptions = UseMutationOptions<
  TClassificationLabel,
  TApiServiceError,
  TClassificationLabelCreateRequestPayload | TClassificationLabelUpdateRequestPayload
>

export type TClassificationLabelDeleteMutationOptions = UseMutationOptions<
  { message: string },
  TApiServiceError,
  { schemaId: string; labelId: string }
>

export const useSchemaLabelsQuery = (
  schemaId: string,
  options?: Omit<
    UseQueryOptions<TClassificationLabel[], TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_SCHEMA_LABELS_QUERY_KEY, schemaId],
    queryFn: () => classificationLabelService.getSchemaLabels(schemaId),
    enabled: !!schemaId,
    ...options,
  })
}

export const useLabelByIdQuery = (
  schemaId: string,
  labelId: string,
  options?: Omit<
    UseQueryOptions<TClassificationLabel, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_LABEL_BY_ID_QUERY_KEY, schemaId, labelId],
    queryFn: () => classificationLabelService.getLabelById(schemaId, labelId),
    enabled: !!schemaId && !!labelId,
    ...options,
  })
}

export const useCreateLabelMutation = (
  schemaId: string,
  options?: TClassificationLabelMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TClassificationLabelCreateRequestPayload) =>
      await classificationLabelService.createLabel(schemaId, payload),
    ...options,
  })
}

export const useUpdateLabelMutation = (
  schemaId: string,
  options?: TClassificationLabelMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TClassificationLabelUpdateRequestPayload) =>
      await classificationLabelService.updateLabel(schemaId, payload.id, payload),
    ...options,
  })
}

export const useDeleteLabelMutation = (
  options?: TClassificationLabelDeleteMutationOptions
) => {
  return useMutation({
    mutationFn: async ({ schemaId, labelId }: { schemaId: string; labelId: string }) =>
      await classificationLabelService.deleteLabel(schemaId, labelId),
    ...options,
  })
}