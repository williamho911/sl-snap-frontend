import { useMutation, UseMutationOptions } from '@tanstack/react-query'
import { classifierService, ClassificationJobPayload, ClassificationJobResponse } from './classifier.service'
import { documentService } from '@/api/document/document.service'

export interface CreateClassificationJobInput {
  documentId: string
  sentimentPrompt: string
  categoryPrompt: string
  productPrompt: string
  batchSize?: number
  processAllBatches?: boolean
  saveToDatabase?: boolean
}

export type CreateClassificationJobMutationOptions = UseMutationOptions<
  ClassificationJobResponse,
  Error,
  CreateClassificationJobInput
>

export const useCreateClassificationJobMutation = (
  options?: CreateClassificationJobMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: CreateClassificationJobInput): Promise<ClassificationJobResponse> => {
      console.log('🚀 Starting classification job for document:', payload.documentId)
      
      // Step 1: Get document details to extract S3 key
      const document = await documentService.getDocument(payload.documentId)
      
      if (!document?.key) {
        throw new Error('Document not found or missing S3 key')
      }

      console.log('📄 Document found:', {
        id: document.id,
        name: document.name,
        key: document.key,
        mime: document.mime
      })
      
      // Step 2: Call classifier service with form data
      return await classifierService.queueS3Classification({
        s3_file_key: document.key,
        sentiment_prompt: payload.sentimentPrompt,
        category_prompt: payload.categoryPrompt,
        product_prompt: payload.productPrompt,
        batch_size: payload.batchSize ?? 100,
        process_all_batches: payload.processAllBatches ?? true,
        save_to_database: payload.saveToDatabase ?? true,
      })
    },
    ...options,
  })
}