export type UploadStatus = 'pending' | 'uploading' | 'completed' | 'error'

export interface UploadTask {
  id: string
  file: File
  name: string
  size: number
  type: string
  status: UploadStatus
  progress: number
  uploadedBytes: number
  speed: number // bytes per second
  estimatedTimeRemaining: number // seconds
  errorMessage?: string
  createdAt: number
  startedAt?: number
  completedAt?: number
  retryCount: number
  maxRetries: number
}

export interface UploadError {
  message: string
  code?: string
  timestamp: number
  retryable: boolean
}

export interface UploadProgress {
  uploadedBytes: number
  totalBytes: number
  percentage: number
  speed: number
  estimatedTimeRemaining: number
}

export interface UploadQueueStats {
  total: number
  pending: number
  uploading: number
  completed: number
  failed: number
}

export interface UploadConfig {
  maxConcurrentUploads: number
  maxRetries: number
  retryDelay: number // milliseconds
  chunkSize?: number // for future chunked uploads
  autoStart: boolean
  allowedFileTypes: string[]
  maxFileSize: number
  maxFiles: number
}
