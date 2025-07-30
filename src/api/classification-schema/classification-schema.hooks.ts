import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { classificationSchemaService } from '@/api/classification-schema/classification-schema.service.ts'
import {
  TClassificationSchemaCreateRequestPayload,
  TClassificationSchemaUpdateRequestPayload,
  TClassificationSchemaCreateChildRequestPayload,
  TClassificationSchemaMoveNodeRequestPayload,
} from '@/api/classification-schema/classification-schema.types.ts'
import { 
  TClassificationSchemaListSchema,
  TClassificationSchemaTreeSchema 
} from '@/features/app/tenant-settings/classification-schemas/schemas/classification-schema-list.schema.ts'

export const GET_PAGINATED_CLASSIFICATION_SCHEMA_QUERY_KEY = 'paginated-classification-schemas'
export const GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY = 'all-classification-schemas'
export const GET_CLASSIFICATION_SCHEMA_BY_ID_QUERY_KEY = 'classification-schema-by-id'
export const GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY = 'classification-schema-tree'
export const GET_CLASSIFICATION_SCHEMA_CHILDREN_QUERY_KEY = 'classification-schema-children'
export const GET_CLASSIFICATION_SCHEMA_ANCESTORS_QUERY_KEY = 'classification-schema-ancestors'

export type TClassificationSchemaMutationOptions = UseMutationOptions<
  TClassificationSchemaListSchema,
  TApiServiceError,
  TClassificationSchemaCreateRequestPayload | TClassificationSchemaUpdateRequestPayload
>

export type TClassificationSchemaDeleteMutationOptions = UseMutationOptions<
  { message: string },
  TApiServiceError,
  string
>

export const useClassificationSchemaListQuery = (
  { pageIndex, pageSize }: { pageIndex: number; pageSize: number },
  options?: Omit<
    UseQueryOptions<
      { items: TClassificationSchemaListSchema[]; count: number },
      TApiServiceError
    >,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_PAGINATED_CLASSIFICATION_SCHEMA_QUERY_KEY, { pageIndex, pageSize }],
    queryFn: () =>
      classificationSchemaService.getPaginatedClassificationSchemas({
        pageIndex,
        pageSize,
      }),
    ...options,
  })
}

export const useAllClassificationSchemasQuery = (
  options?: Omit<
    UseQueryOptions<TClassificationSchemaListSchema[], TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY],
    queryFn: () => classificationSchemaService.getAllClassificationSchemas(),
    ...options,
  })
}

export const useClassificationSchemaByIdQuery = (
  id: string,
  options?: Omit<
    UseQueryOptions<TClassificationSchemaListSchema, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CLASSIFICATION_SCHEMA_BY_ID_QUERY_KEY, id],
    queryFn: () => classificationSchemaService.getClassificationSchemaById(id),
    enabled: !!id,
    ...options,
  })
}

export const useClassificationSchemaCreateMutation = (
  options?: TClassificationSchemaMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TClassificationSchemaCreateRequestPayload) =>
      await classificationSchemaService.createClassificationSchema(payload),
    ...options,
  })
}

export const useClassificationSchemaUpdateMutation = (
  options?: TClassificationSchemaMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TClassificationSchemaUpdateRequestPayload) =>
      await classificationSchemaService.updateClassificationSchema(payload),
    ...options,
  })
}

export const useClassificationSchemaDeleteMutation = (
  options?: TClassificationSchemaDeleteMutationOptions
) => {
  return useMutation({
    mutationFn: async (id: string) =>
      await classificationSchemaService.deleteClassificationSchema(id),
    ...options,
  })
}

// Tree-specific hooks
export const useClassificationSchemaTreeQuery = (
  options?: Omit<
    UseQueryOptions<TClassificationSchemaTreeSchema, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY],
    queryFn: () => classificationSchemaService.getClassificationSchemaTree(),
    ...options,
  })
}

export const useClassificationSchemaChildrenQuery = (
  parentId: string | null,
  options?: Omit<
    UseQueryOptions<TClassificationSchemaListSchema[], TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CLASSIFICATION_SCHEMA_CHILDREN_QUERY_KEY, parentId],
    queryFn: () => classificationSchemaService.getClassificationSchemaChildren(parentId),
    ...options,
  })
}

export const useClassificationSchemaAncestorsQuery = (
  nodeId: string,
  options?: Omit<
    UseQueryOptions<TClassificationSchemaListSchema[], TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CLASSIFICATION_SCHEMA_ANCESTORS_QUERY_KEY, nodeId],
    queryFn: () => classificationSchemaService.getClassificationSchemaAncestors(nodeId),
    enabled: !!nodeId,
    ...options,
  })
}

export const useClassificationSchemaCreateChildMutation = (
  options?: TClassificationSchemaMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TClassificationSchemaCreateChildRequestPayload) =>
      await classificationSchemaService.createChildClassificationSchema(payload),
    ...options,
  })
}

export const useClassificationSchemaMoveNodeMutation = (
  options?: TClassificationSchemaMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TClassificationSchemaMoveNodeRequestPayload) =>
      await classificationSchemaService.moveClassificationSchemaNode(payload),
    ...options,
  })
}