import { ApiService, TApiServiceOptions } from '@/api/apiService.ts'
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

  async createDocument(
    file: File,
    fileId: string,
    options?: TApiServiceOptions
  ) {
    const formData = new FormData()
    console.log('CV', file)
    formData.append('files', file)
    console.log('formData', formData)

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

  getDocumentMappings(documentId: string, options?: TApiServiceOptions) {
    return apiService.get<{ data: any[]; columns: string[] }>(
        `${this.rootEndpoint}/${documentId}/mappings`,
        options
    )
  }
}

export const documentService = new DocumentService()
