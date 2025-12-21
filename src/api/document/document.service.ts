import { handleAsync } from '@/utils'
import {
  ApiService,
  TApiServiceError,
  TApiServiceOptions,
} from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'

const apiService = new ApiService({ timeout: 1000000 })
apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class DocumentService {
  rootEndpoint = `documents` as const

  async createDocument(file: File, fileId: string) {
    const formData = new FormData()
    formData.append('files', file)

    return apiService.kyInstance
      .post(`${this.rootEndpoint}/${fileId}`, {
        body: formData,
        timeout: 10000000,
        headers: {
          'Content-Type': undefined,
        },
      })
      .json()
  }

  getPaginatedDocuments(
    pagination: { pageIndex: number; pageSize: number },
    options?: TApiServiceOptions
  ) {
    const { pageIndex, pageSize } = pagination
    return apiService.get<{ items: TDocumentListSchema[]; count: number }>(
      `${this.rootEndpoint}?page=${pageIndex + 1}&perPage=${pageSize}`,
      options
    )
  }

  getDocument(documentId: string, options?: TApiServiceOptions) {
    return apiService.get<TDocumentListSchema>(
      `${this.rootEndpoint}/${documentId}`,
      options
    )
  }

  getDocumentFields(documentFieldId: string, options?: TApiServiceOptions) {
    return apiService.get(
      `${this.rootEndpoint}/${documentFieldId}/fields`,
      options
    )
  }

  getPaginatedDocumentFieldValues(
    documentFieldId: string,
    pagination: { pageIndex: number; pageSize: number },
    options?: TApiServiceOptions
  ) {
    const { pageIndex, pageSize } = pagination
    return apiService.get<{ items: TDocumentListSchema[]; count: number }>(
      `${this.rootEndpoint}/${documentFieldId}/mapped-values?page=${pageIndex + 1}&perPage=${pageSize}`,
      options
    )
  }

  getDocumentMappings(documentId: string, options?: TApiServiceOptions) {
    return apiService.get<{
      data: Record<string, unknown>[]
      columns: string[]
    }>(`${this.rootEndpoint}/${documentId}/mappings`, options)
  }

  createDocumentFieldMappings(
    documentId: string,
    payload: Record<string, unknown>,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, boolean>(() =>
      apiService.post<boolean>(
        `${this.rootEndpoint}/${documentId}/mappings/create`,
        payload,
        options
      )
    )
  }

  updateDocumentClassificationSchema(
    documentId: string,
    classificationSchemaId: string,
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, any>(() =>
      apiService.put<any>(
        `${this.rootEndpoint}/${documentId}/classification-schema`,
        { classificationSchemaId },
        options
      )
    )
  }

  getDocumentWithClassificationSchema(
    documentId: string,
    options?: TApiServiceOptions
  ) {
    return apiService.get<any>(
      `${this.rootEndpoint}/${documentId}/with-classification`,
      options
    )
  }

  createDocumentClassifier(
    documentId: string,
    payload: {
      datasetIdentifier: string
      templateId?: string
      sentimentPrompt?: string
      categoryPrompt?: string
      productPrompt?: string
    },
    options?: TApiServiceOptions
  ) {
    return handleAsync<TApiServiceError, any>(() =>
      apiService.post<any>(
        `${this.rootEndpoint}/${documentId}/classifiers`,
        payload,
        options
      )
    )
  }

  getClassifierJobResults(documentId: string, options?: TApiServiceOptions) {
    return apiService.get<{
      document: { id: string }
      classifier: {
        id: string
        taskId: string
        datasetIdentifier: string
        createdAt: string
        updatedAt: string
      }
      jobResults: {
        job_id?: string
        task_id?: string
        status?: string
        progress?: number
        result?: any
        error?: string
        created_at?: string
        updated_at?: string
        completed_at?: string
      }
    }>(`${this.rootEndpoint}/${documentId}/classifiers/job-results`, options)
  }
}

export const documentService = new DocumentService()
