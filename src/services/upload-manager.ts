import { QueryClient } from '@tanstack/react-query'
import { useStore } from '@/store/store'
import { UploadTask } from '@/store/upload/types'
import { GET_PAGINATED_DOCUMENT_QUERY_KEY } from '@/api/document'
import { documentService } from '@/api/document/document.service'
import { toast } from '@/hooks/use-toast'

export class UploadManagerService {
  private static instance: UploadManagerService | null = null
  private intervalId: NodeJS.Timeout | null = null
  private isInitialized = false
  private queryClient: QueryClient | null = null

  private constructor() {
    this.initialize()
  }

  public static getInstance(): UploadManagerService {
    if (!UploadManagerService.instance) {
      UploadManagerService.instance = new UploadManagerService()
    }
    return UploadManagerService.instance
  }

  public setQueryClient(queryClient: QueryClient) {
    this.queryClient = queryClient
  }

  private initialize() {
    if (this.isInitialized) return

    // Start the upload processor
    this.startProcessor()

    // Clean up old tasks on initialization
    this.cleanupOldTasks()

    // Set up periodic cleanup
    setInterval(() => {
      this.cleanupOldTasks()
    }, 60000) // Clean up every minute

    this.isInitialized = true
  }

  private startProcessor() {
    if (this.intervalId) return

    this.intervalId = setInterval(() => {
      this.processQueue()
    }, 2000) // Check queue every 2 seconds to reduce race conditions
  }

  private stopProcessor() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  private async processQueue() {
    const store = useStore.getState()

    if (!store.isProcessing) {
      store.startProcessing()
    }

    const pendingTasks = store.getTasksByStatus('pending')
    const currentActiveUploads = store.activeUploads.length
    const maxConcurrent = store.config.maxConcurrentUploads

    // Start uploads up to the concurrent limit
    const tasksToStart = pendingTasks.slice(
      0,
      maxConcurrent - currentActiveUploads
    )

    for (const task of tasksToStart) {
      // Double-check that the task is still pending and not already being processed
      const currentTask = store.getTaskById(task.id)
      if (
        currentTask &&
        currentTask.status === 'pending' &&
        !store.activeUploads.includes(task.id)
      ) {
        if (store.activeUploads.length < maxConcurrent) {
          this.startUpload(task)
        }
      }
    }

    // Check if we should stop processing
    const stats = store.getUploadStats()
    if (stats.pending === 0 && stats.uploading === 0) {
      store.stopProcessing()
    }
  }

  private async startUpload(task: UploadTask) {
    const store = useStore.getState()

    // Check if task is still pending
    const currentTask = store.getTaskById(task.id)
    if (!currentTask || currentTask.status !== 'pending') {
      return
    }

    // Update task status to uploading
    store.startUpload(task.id)

    try {
      await this.uploadFile(task)
    } catch (error) {
      this.handleUploadError(task.id, error)
    }
  }

  private async uploadFile(task: UploadTask): Promise<void> {
    const store = useStore.getState()

    // Double-check task status before starting upload
    const currentTask = store.getTaskById(task.id)
    if (!currentTask || currentTask.status !== 'uploading') {
      return // Task was cancelled or completed by another process
    }

    let progressInterval: NodeJS.Timeout | null = null

    try {
      // Start with initial progress
      store.updateUploadProgress(task.id, 0)

      // Simulate progress during upload since we don't have real progress tracking yet
      // This can be enhanced later with proper progress tracking
      progressInterval = setInterval(() => {
        const current = store.getTaskById(task.id)
        if (current && current.status === 'uploading' && current.progress < 90) {
          const newProgress = Math.min(current.progress + 10, 90)
          store.updateUploadProgress(
            task.id,
            Math.round((newProgress / 100) * task.size)
          )
        }
      }, 500)

      // Make the actual API call
      await documentService.createDocument(task.file, task.id)

      // Clear the progress interval
      if (progressInterval) {
        clearInterval(progressInterval)
        progressInterval = null
      }

      // Complete the upload
      store.updateUploadProgress(task.id, task.size) // 100% progress
      
      // Double-check task status before marking as completed
      const finalTask = store.getTaskById(task.id)
      if (finalTask && finalTask.status === 'uploading') {
        store.updateUploadStatus(task.id, 'completed')

        // Invalidate document queries to refresh the table
        if (this.queryClient) {
          this.queryClient.invalidateQueries({
            queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY],
          })
        }

        toast({
          title: 'Upload Complete',
          description: `${task.name} uploaded successfully`,
        })
      }
    } catch (error) {
      // Clean up progress interval if there's an error
      if (progressInterval) {
        clearInterval(progressInterval)
      }
      
      // If there's any error during upload, re-throw it to be handled by startUpload
      throw error
    }
  }

  private handleUploadError(taskId: string, error: unknown) {
    const store = useStore.getState()
    const task = store.getTaskById(taskId)

    if (!task) return

    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred'

    // Immediately set status to error to show user the failure
    store.updateUploadStatus(taskId, 'error', errorMessage)

    // Check if we should retry
    if (task.retryCount < task.maxRetries) {
      toast({
        title: 'Upload Failed',
        description: `${task.name} failed. Retrying in ${store.config.retryDelay / 1000} seconds... (${task.retryCount + 1}/${task.maxRetries})`,
        variant: 'destructive',
      })

      setTimeout(() => {
        store.retryUpload(taskId)
      }, store.config.retryDelay)
    } else {
      toast({
        title: 'Upload Failed',
        description: `${task.name} failed after ${task.maxRetries} attempts: ${errorMessage}`,
        variant: 'destructive',
      })
    }
  }

  // Public methods for upload control
  public addFiles(files: File[]): string[] {
    const store = useStore.getState()
    try {
      return store.addToQueue(files)
    } catch (error) {
      // Enhance error message with current state info
      if (error instanceof Error && error.message.includes('Maximum')) {
        const activeCount = store.queue.filter((task) =>
          ['pending', 'uploading'].includes(task.status)
        ).length
        const maxFiles = store.config.maxFiles
        throw new Error(
          `Cannot add ${files.length} file(s). You have ${activeCount} active uploads. Maximum ${maxFiles} active uploads allowed. Please wait for current uploads to complete or remove them.`
        )
      }
      throw error
    }
  }

  public retryUpload(taskId: string) {
    const store = useStore.getState()
    store.retryUpload(taskId)
  }

  public removeFromQueue(taskIds: string[]) {
    const store = useStore.getState()
    store.removeFromQueue(taskIds)
  }

  public clearCompleted() {
    const store = useStore.getState()
    store.clearCompleted()
  }

  public clearAll() {
    const store = useStore.getState()
    store.clearQueue()
  }

  private cleanupOldTasks() {
    const store = useStore.getState()
    store.cleanupOldTasks()
  }

  // Recovery method for app initialization
  public recoverUploads() {
    const store = useStore.getState()

    // Only reset uploading tasks that are genuinely interrupted (older than 30 seconds)
    const now = Date.now()
    const interruptedTasks = store
      .getTasksByStatus('uploading')
      .filter((task) => {
        // If task has a startedAt timestamp and it's been more than 30 seconds, consider it interrupted
        return task.startedAt && now - task.startedAt > 30000
      })

    interruptedTasks.forEach((task) => {
      store.updateUploadStatus(task.id, 'pending')
    })

    // Clear active uploads list only if we found interrupted tasks
    if (interruptedTasks.length > 0) {
      store.stopProcessing()
    }

    // Restart processing if there are pending tasks
    const pendingTasks = store.getTasksByStatus('pending')
    if (pendingTasks.length > 0) {
      store.startProcessing()
    }
  }

  public destroy() {
    this.stopProcessor()
    UploadManagerService.instance = null
  }
}
