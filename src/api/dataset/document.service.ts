import { handleAsync } from '@/utils'
import {
  ApiService,
  TApiServiceError,
  TApiServiceOptions,
} from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'
import {
  PreviewMappingRequest,
  PreviewMappingResponse,
  ConfirmMappingRequest,
  ConfirmMappingResponse,
  GetMappingResponse,
  FieldInfoResponse,
  InvalidRecordsResponse,
} from './document.types'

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
      targetDatasetId?: string
      templateId?: string
      sentimentPrompt?: string
      categoryPrompt?: string
      productPrompt?: string
      llmModel?: string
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
        classifierTemplateId?: string
        classifierTemplate?: {
          id: string
          templateName: string
        }
        llmModel?: string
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

  // ============================================================================
  // COLUMN MAPPING METHODS
  // ============================================================================

  getPreviewMapping(payload: PreviewMappingRequest, options?: TApiServiceOptions) {
    return apiService.post<PreviewMappingResponse>(
      `${this.rootEndpoint}/column-mapping/preview`,
      payload,
      options
    )
  }

  confirmColumnMapping(payload: ConfirmMappingRequest, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, ConfirmMappingResponse>(() =>
      apiService.post<ConfirmMappingResponse>(
        `${this.rootEndpoint}/column-mapping/confirm`,
        payload,
        options
      )
    )
  }

  getColumnMapping(documentId: string, options?: TApiServiceOptions) {
    return apiService.get<GetMappingResponse>(
      `${this.rootEndpoint}/column-mapping/${documentId}`,
      options
    )
  }

  deleteColumnMapping(documentId: string, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, { success: boolean; deleted_count: number; message: string }>(() =>
      apiService.delete<{ success: boolean; deleted_count: number; message: string }>(
        `${this.rootEndpoint}/column-mapping/${documentId}`,
        options
      )
    )
  }

  getColumnMappingFieldInfo(options?: TApiServiceOptions) {
    return apiService.get<FieldInfoResponse>(
      `${this.rootEndpoint}/column-mapping-field-info`,
      options
    )
  }

  listClassifierDatasets(search?: string, options?: TApiServiceOptions) {
    const params = search ? `?search=${encodeURIComponent(search)}` : ''
    return apiService.get<Array<{ id: string; name: string; identifier: string }>>(
      `${this.rootEndpoint}/datasets/list${params}`,
      options
    )
  }

  deleteDocument(documentId: string, options?: TApiServiceOptions) {
    return apiService.delete<{ success: boolean; documentId: string; classifierResult?: any }>(
      `${this.rootEndpoint}/${documentId}`,
      undefined,
      options
    )
  }

  cancelClassifierJob(documentId: string, options?: TApiServiceOptions) {
    return apiService.delete<{ cancelled: boolean; message: string }>(
      `${this.rootEndpoint}/${documentId}/classifiers/cancel`,
      options
    )
  }

  pauseClassifierJob(documentId: string, options?: TApiServiceOptions) {
    return apiService.post<{ job_id: string; status: string; message: string }>(
      `${this.rootEndpoint}/${documentId}/classifiers/pause`,
      {},
      options
    )
  }

  resumeClassifierJob(documentId: string, options?: TApiServiceOptions) {
    return apiService.post<{ job_id: string; status: string; message: string }>(
      `${this.rootEndpoint}/${documentId}/classifiers/resume`,
      {},
      options
    )
  }

  retryClassifierJob(documentId: string, options?: TApiServiceOptions) {
    return apiService.post<{ job_id: string; status: string; message: string }>(
      `${this.rootEndpoint}/${documentId}/classifiers/retry`,
      {},
      options
    )
  }

  approveDocument(documentId: string, options?: TApiServiceOptions) {
    return apiService.post<TDocumentListSchema>(
      `${this.rootEndpoint}/${documentId}/approve`,
      {},
      options
    )
  }

  rejectDocument(documentId: string, reason: string, options?: TApiServiceOptions) {
    return apiService.post<TDocumentListSchema>(
      `${this.rootEndpoint}/${documentId}/reject`,
      { reason },
      options
    )
  }

  getInvalidRecords(documentId: string, limit: number = 100, offset: number = 0, options?: TApiServiceOptions) {
    return apiService.get<InvalidRecordsResponse>(
      `${this.rootEndpoint}/${documentId}/classifiers/invalid-records`,
      {
        ...options,
        searchParams: { limit, offset }
      }
    )
  }
}

export const documentService = new DocumentService()
