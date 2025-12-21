import ky from 'ky'
import { classifierApiURL } from '@/utils/env'

export interface ClassificationJobPayload {
  s3_file_key: string
  sentiment_prompt?: string
  category_prompt?: string
  product_prompt?: string
  batch_size?: number
  process_all_batches?: boolean
  save_to_database?: boolean
}

export interface ClassificationJobResponse {
  job_id?: string
  status?: string
  message?: string
  [key: string]: any
}

class ClassifierService {
  private kyInstance = ky.create({
    prefixUrl: classifierApiURL().toString(),
    timeout: 30000, // 30 second timeout for classification jobs
    retry: {
      limit: 2,
    },
  })

  async queueS3Classification(payload: ClassificationJobPayload): Promise<ClassificationJobResponse> {
    try {
      // Create FormData object as required by the FastAPI endpoint
      const formData = new FormData()
      
      // Required field
      formData.append('s3_file_key', payload.s3_file_key)
      
      // Optional prompt fields
      if (payload.sentiment_prompt) {
        formData.append('sentiment_prompt', payload.sentiment_prompt)
      }
      if (payload.category_prompt) {
        formData.append('category_prompt', payload.category_prompt)
      }
      if (payload.product_prompt) {
        formData.append('product_prompt', payload.product_prompt)
      }
      
      // Optional configuration parameters with defaults
      formData.append('batch_size', String(payload.batch_size ?? 100))
      formData.append('process_all_batches', String(payload.process_all_batches ?? true))
      formData.append('save_to_database', String(payload.save_to_database ?? true))

      console.log('🔄 Sending classification request to:', classifierApiURL('classifier/v1/classification/queue-s3-classification').toString())
      console.log('📝 Form data entries:')
      for (const [key, value] of formData.entries()) {
        console.log(`  ${key}:`, typeof value === 'string' && value.length > 100 ? value.substring(0, 100) + '...' : value)
      }

      const response = await this.kyInstance.post('classifier/v1/classification/queue-s3-classification', {
        body: formData,
        // Let browser set Content-Type with boundary for multipart/form-data
      }).json<ClassificationJobResponse>()

      console.log('✅ Classification job response:', response)
      return response

    } catch (error) {
      console.error('❌ Classification job failed:', error)
      
      // Enhanced error handling
      if (error instanceof Error) {
        throw new Error(`Classification service error: ${error.message}`)
      }
      
      throw new Error('Unknown error occurred while queuing classification job')
    }
  }
}

export const classifierService = new ClassifierService()