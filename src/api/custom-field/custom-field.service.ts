import { handleAsync } from '@/utils'
import {
  ApiService,
  TApiServiceError,
  TApiServiceOptions,
} from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import {
  TCustomFieldEditRequestPayload,
  TCustomFieldUpdateRequestPayload,
} from '@/api/custom-field/custom-field.types'
import { TCustomFieldListSchema } from '@/features/app/settings/custom-fields/schemas/custom-field-list.schema'

const apiService = new ApiService()
apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class CustomFieldService {
  rootEndpoint = `custom-fields` as const

  getPaginatedCustomFields(
    pagination: { pageIndex: number; pageSize: number },
    options?: TApiServiceOptions
  ) {
    const { pageIndex, pageSize } = pagination
    return apiService.get<{ items: TCustomFieldListSchema[]; count: number }>(
      `${this.rootEndpoint}?page=${pageIndex + 1}&perPage=${pageSize}`,
      options
    )
  }

  customFieldEdit(
    payload: TCustomFieldEditRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, boolean>(() =>
      apiService.post<boolean>(`${this.rootEndpoint}`, payload, options)
    )
  }

  customFieldUpdate(
    payload: TCustomFieldUpdateRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, boolean>(() =>
      apiService.patch<boolean>(`${this.rootEndpoint}`, payload, options)
    )
  }
}

export const customFieldService = new CustomFieldService()
