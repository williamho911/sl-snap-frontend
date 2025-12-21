import { handleAsync } from '@/utils'
import {
  ApiService,
  TApiServiceError,
  TApiServiceOptions,
} from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import { 
  ClassifierTemplate,
  CreateClassifierTemplatePayload,
  UpdateClassifierTemplatePayload,
  GetClassifierTemplateListParams
} from './classifier-template.types'

const apiService = new ApiService({ timeout: 1000000 })
apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class ClassifierTemplateService {
  rootEndpoint = `documents` as const

  async createTemplate(payload: CreateClassifierTemplatePayload, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, ClassifierTemplate>(() =>
      apiService.post<ClassifierTemplate>(
        `${this.rootEndpoint}/classifier-templates`,
        payload,
        options
      )
    )
  }

  async getTemplates(params?: GetClassifierTemplateListParams, options?: TApiServiceOptions) {
    const searchParams = new URLSearchParams()
    
    if (params?.search) {
      searchParams.append('search', params.search)
    }
    if (params?.includePublic !== undefined) {
      searchParams.append('includePublic', params.includePublic.toString())
    }
    if (params?.createdBy) {
      searchParams.append('createdBy', params.createdBy)
    }

    const queryString = searchParams.toString()
    const url = queryString 
      ? `${this.rootEndpoint}/classifier-templates?${queryString}`
      : `${this.rootEndpoint}/classifier-templates`

    return apiService.get<ClassifierTemplate[]>(url, options)
  }

  async getTemplate(templateId: string, options?: TApiServiceOptions) {
    return apiService.get<ClassifierTemplate>(
      `${this.rootEndpoint}/classifier-templates/${templateId}`,
      options
    )
  }

  async updateTemplate(
    templateId: string,
    payload: UpdateClassifierTemplatePayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, ClassifierTemplate>(() =>
      apiService.put<ClassifierTemplate>(
        `${this.rootEndpoint}/classifier-templates/${templateId}`,
        payload,
        options
      )
    )
  }

  async deleteTemplate(templateId: string, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, { message: string }>(() =>
      apiService.delete<{ message: string }>(
        `${this.rootEndpoint}/classifier-templates/${templateId}`,
        options
      )
    )
  }
}

export const classifierTemplateService = new ClassifierTemplateService()