import { handleAsync } from '@/utils'
import {
  ApiService,
  TApiServiceError,
  TApiServiceOptions,
} from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import {
  TClassificationLabelCreateRequestPayload,
  TClassificationLabelUpdateRequestPayload,
} from './classification-label.types'
import { TClassificationLabel } from '@/features/app/tenant-settings/classification-schemas/schemas/classification-label.schema'

const apiService = new ApiService()
apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class ClassificationLabelService {
  getSchemaLabels(schemaId: string, options?: TApiServiceOptions) {
    return apiService.get<TClassificationLabel[]>(
      `classification-schemas/${schemaId}/labels`,
      options
    )
  }

  getLabelById(schemaId: string, labelId: string, options?: TApiServiceOptions) {
    return apiService.get<TClassificationLabel>(
      `classification-schemas/${schemaId}/labels/${labelId}`,
      options
    )
  }

  createLabel(
    schemaId: string,
    payload: TClassificationLabelCreateRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, TClassificationLabel>(() =>
      apiService.post<TClassificationLabel>(
        `classification-schemas/${schemaId}/labels`,
        payload,
        options
      )
    )
  }

  updateLabel(
    schemaId: string,
    labelId: string,
    payload: TClassificationLabelUpdateRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, TClassificationLabel>(() =>
      apiService.patch<TClassificationLabel>(
        `classification-schemas/${schemaId}/labels/${labelId}`,
        payload,
        options
      )
    )
  }

  deleteLabel(schemaId: string, labelId: string, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, { message: string }>(() =>
      apiService.delete<{ message: string }>(
        `classification-schemas/${schemaId}/labels/${labelId}`,
        options
      )
    )
  }
}

export const classificationLabelService = new ClassificationLabelService()