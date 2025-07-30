import { handleAsync } from '@/utils'
import {
  ApiService,
  TApiServiceError,
  TApiServiceOptions,
} from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import {
  TClassificationSchemaCreateRequestPayload,
  TClassificationSchemaUpdateRequestPayload,
  TClassificationSchemaCreateChildRequestPayload,
  TClassificationSchemaMoveNodeRequestPayload,
} from '@/api/classification-schema/classification-schema.types'
import { 
  TClassificationSchemaListSchema,
  TClassificationSchemaTreeSchema 
} from '@/features/app/tenant-settings/classification-schemas/schemas/classification-schema-list.schema'

const apiService = new ApiService()
apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class ClassificationSchemaService {
  rootEndpoint = `classification-schemas` as const

  getPaginatedClassificationSchemas(
    pagination: { pageIndex: number; pageSize: number },
    options?: TApiServiceOptions
  ) {
    const { pageIndex, pageSize } = pagination
    return apiService.get<{ items: TClassificationSchemaListSchema[]; count: number }>(
      `${this.rootEndpoint}?page=${pageIndex + 1}&perPage=${pageSize}`,
      options
    )
  }

  getAllClassificationSchemas(options?: TApiServiceOptions) {
    return apiService.get<TClassificationSchemaListSchema[]>(
      `${this.rootEndpoint}/all`,
      options
    )
  }

  getClassificationSchemaById(id: string, options?: TApiServiceOptions) {
    return apiService.get<TClassificationSchemaListSchema>(
      `${this.rootEndpoint}/${id}`,
      options
    )
  }

  createClassificationSchema(
    payload: TClassificationSchemaCreateRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, TClassificationSchemaListSchema>(() =>
      apiService.post<TClassificationSchemaListSchema>(`${this.rootEndpoint}`, payload, options)
    )
  }

  updateClassificationSchema(
    payload: TClassificationSchemaUpdateRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, TClassificationSchemaListSchema>(() =>
      apiService.patch<TClassificationSchemaListSchema>(`${this.rootEndpoint}`, payload, options)
    )
  }

  deleteClassificationSchema(id: string, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, { message: string }>(() =>
      apiService.delete<{ message: string }>(`${this.rootEndpoint}/${id}`, options)
    )
  }

  // Tree-specific methods
  getClassificationSchemaTree(options?: TApiServiceOptions) {
    return apiService.get<TClassificationSchemaTreeSchema>(
      `${this.rootEndpoint}/tree`,
      options
    )
  }

  getClassificationSchemaChildren(parentId: string | null, options?: TApiServiceOptions) {
    const parent = parentId === null ? 'root' : parentId
    return apiService.get<TClassificationSchemaListSchema[]>(
      `${this.rootEndpoint}/${parent}/children`,
      options
    )
  }

  getClassificationSchemaAncestors(nodeId: string, options?: TApiServiceOptions) {
    return apiService.get<TClassificationSchemaListSchema[]>(
      `${this.rootEndpoint}/${nodeId}/ancestors`,
      options
    )
  }

  createChildClassificationSchema(
    payload: TClassificationSchemaCreateChildRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, TClassificationSchemaListSchema>(() =>
      apiService.post<TClassificationSchemaListSchema>(`${this.rootEndpoint}/create-child`, payload, options)
    )
  }

  moveClassificationSchemaNode(
    payload: TClassificationSchemaMoveNodeRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, TClassificationSchemaListSchema>(() =>
      apiService.post<TClassificationSchemaListSchema>(`${this.rootEndpoint}/move-node`, payload, options)
    )
  }
}

export const classificationSchemaService = new ClassificationSchemaService()