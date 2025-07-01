import { ApiService, TApiServiceOptions } from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import { LLMModelsResponse, UpdateLLMModelRequest } from './tenant-setting.types'

const apiService = new ApiService()

apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class TenantSettingService {
  rootEndpoint = `tenant-settings` as const

  getLLMModels(options?: TApiServiceOptions) {
    return apiService.get<LLMModelsResponse>(
      `${this.rootEndpoint}/llm-models`,
      options
    )
  }

  updateLLMModel(
    modelId: string,
    payload: UpdateLLMModelRequest,
    options?: TApiServiceOptions
  ) {
    return apiService.patch<boolean>(
      `${this.rootEndpoint}/llm-models/${modelId}`,
      payload,
      options
    )
  }
}

export const tenantSettingService = new TenantSettingService()