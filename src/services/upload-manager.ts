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

    // Process uploads for all tenants
    const allTenantIds = Object.keys(store.tenantQueues)
    const maxConcurrent = store.config.maxConcurrentUploads
    let totalActiveUploads = 0

    // Count total active uploads across all tenants
    for (const tenantId of allTenantIds) {
      totalActiveUploads += store.getTenantActiveUploads(tenantId).length
    }

    // Process each tenant's queue
    for (const tenantId of allTenantIds) {
      const pendingTasks = store.getTasksByStatus('pending', tenantId)
      const tenantActiveUploads = store.getTenantActiveUploads(tenantId)
      
      // Calculate how many more uploads we can start for this tenant
      const availableSlots = maxConcurrent - totalActiveUploads
      if (availableSlots <= 0) break

      const tasksToStart = pendingTasks.slice(0, availableSlots)

      for (const task of tasksToStart) {
        const currentTask = store.getTaskById(task.id, tenantId)
        if (
          currentTask &&
          currentTask.status === 'pending' &&
          !tenantActiveUploads.includes(task.id)
        ) {
          if (totalActiveUploads < maxConcurrent) {
            this.startUpload(task, tenantId)
            totalActiveUploads++
          }
        }
      }
    }

    // Check if we should stop processing
    let totalPending = 0
    let totalUploading = 0
    for (const tenantId of allTenantIds) {
      const stats = store.getUploadStats(tenantId)
      totalPending += stats.pending
      totalUploading += stats.uploading
    }

    if (totalPending === 0 && totalUploading === 0) {
      store.stopProcessing()
    }
  }

  private async startUpload(task: UploadTask, tenantId: string) {
    const store = useStore.getState()

    // Check if task is still pending
    const currentTask = store.getTaskById(task.id, tenantId)
    if (!currentTask || currentTask.status !== 'pending') {
      return
    }

    // Update task status to uploading
    store.startUpload(task.id, tenantId)

    try {
      await this.uploadFile(task, tenantId)
    } catch (error) {
      this.handleUploadError(task.id, tenantId, error)
    }
  }

  private async uploadFile(task: UploadTask, tenantId: string): Promise<void> {
    const store = useStore.getState()

    // Double-check task status before starting upload
    const currentTask = store.getTaskById(task.id, tenantId)
    if (!currentTask || currentTask.status !== 'uploading') {
      return // Task was cancelled or completed by another process
    }

    let progressInterval: NodeJS.Timeout | null = null

    try {
      // Start with initial progress
      store.updateUploadProgress(task.id, tenantId, 0)

      // Simulate progress during upload since we don't have real progress tracking yet
      // This can be enhanced later with proper progress tracking
      progressInterval = setInterval(() => {
        const current = store.getTaskById(task.id, tenantId)
        if (current && current.status === 'uploading' && current.progress < 90) {
          const newProgress = Math.min(current.progress + 10, 90)
          store.updateUploadProgress(
            task.id,
            tenantId,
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
      store.updateUploadProgress(task.id, tenantId, task.size) // 100% progress
      
      // Double-check task status before marking as completed
      const finalTask = store.getTaskById(task.id, tenantId)
      if (finalTask && finalTask.status === 'uploading') {
        store.updateUploadStatus(task.id, tenantId, 'completed')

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

  private handleUploadError(taskId: string, tenantId: string, error: unknown) {
    const store = useStore.getState()
    const task = store.getTaskById(taskId, tenantId)

    if (!task) return

    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred'

    // Immediately set status to error to show user the failure
    store.updateUploadStatus(taskId, tenantId, 'error', errorMessage)

    // Check if we should retry
    if (task.retryCount < task.maxRetries) {
      toast({
        title: 'Upload Failed',
        description: `${task.name} failed. Retrying in ${store.config.retryDelay / 1000} seconds... (${task.retryCount + 1}/${task.maxRetries})`,
        variant: 'destructive',
      })

      setTimeout(() => {
        store.retryUpload(taskId, tenantId)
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
  public addFiles(files: File[], tenantId: string): string[] {
    const store = useStore.getState()
    try {
      return store.addToQueue(files, tenantId)
    } catch (error) {
      // Enhance error message with current state info
      if (error instanceof Error && error.message.includes('Maximum')) {
        const tenantQueue = store.getTenantQueue(tenantId)
        const activeCount = tenantQueue.filter((task) =>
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

  public retryUpload(taskId: string, tenantId: string) {
    const store = useStore.getState()
    store.retryUpload(taskId, tenantId)
  }

  public removeFromQueue(taskIds: string[], tenantId: string) {
    const store = useStore.getState()
    store.removeFromQueue(taskIds, tenantId)
  }

  public clearCompleted(tenantId: string) {
    const store = useStore.getState()
    store.clearCompleted(tenantId)
  }

  public clearAll(tenantId: string) {
    const store = useStore.getState()
    store.clearQueue(tenantId)
  }

  private cleanupOldTasks() {
    const store = useStore.getState()
    // Clean up old tasks for all tenants
    const allTenantIds = Object.keys(store.tenantQueues)
    for (const tenantId of allTenantIds) {
      store.cleanupOldTasks(tenantId)
    }
  }

  // Recovery method for app initialization
  public recoverUploads() {
    const store = useStore.getState()
    const allTenantIds = Object.keys(store.tenantQueues)

    let hasInterruptedTasks = false
    let hasPendingTasks = false

    // Process each tenant's uploads
    for (const tenantId of allTenantIds) {
      // Only reset uploading tasks that are genuinely interrupted (older than 30 seconds)
      const now = Date.now()
      const interruptedTasks = store
        .getTasksByStatus('uploading', tenantId)
        .filter((task) => {
          // If task has a startedAt timestamp and it's been more than 30 seconds, consider it interrupted
          return task.startedAt && now - task.startedAt > 30000
        })

      interruptedTasks.forEach((task) => {
        store.updateUploadStatus(task.id, tenantId, 'pending')
      })

      if (interruptedTasks.length > 0) {
        hasInterruptedTasks = true
      }

      // Check for pending tasks
      const pendingTasks = store.getTasksByStatus('pending', tenantId)
      if (pendingTasks.length > 0) {
        hasPendingTasks = true
      }
    }

    // Clear active uploads list only if we found interrupted tasks
    if (hasInterruptedTasks) {
      store.stopProcessing()
    }

    // Restart processing if there are pending tasks
    if (hasPendingTasks) {
      store.startProcessing()
    }
  }

  public destroy() {
    this.stopProcessor()
    UploadManagerService.instance = null
  }
}
