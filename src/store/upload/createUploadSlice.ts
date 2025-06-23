import { type StateCreator } from 'zustand'
import {
  UploadTask,
  UploadStatus,
  UploadConfig,
  UploadQueueStats,
} from './types'

export type TUploadStoreState = {
  queue: UploadTask[]
  activeUploads: string[] // IDs of currently uploading tasks
  isProcessing: boolean
  config: UploadConfig
  lastCleanup: number
}

export type TUploadStoreActions = {
  // Queue management
  addToQueue: (files: File[]) => string[]
  removeFromQueue: (taskIds: string[]) => void
  clearQueue: () => void
  clearCompleted: () => void

  // Upload control
  startUpload: (taskId: string) => void
  retryUpload: (taskId: string) => void

  // Status updates
  updateUploadProgress: (
    taskId: string,
    uploadedBytes: number,
    speed?: number
  ) => void
  updateUploadStatus: (
    taskId: string,
    status: UploadStatus,
    errorMessage?: string
  ) => void

  // Processing control
  startProcessing: () => void
  stopProcessing: () => void

  // Config management
  updateConfig: (config: Partial<UploadConfig>) => void

  // Utility functions
  getUploadStats: () => UploadQueueStats
  getTaskById: (taskId: string) => UploadTask | undefined
  getTasksByStatus: (status: UploadStatus) => UploadTask[]

  // Cleanup
  cleanupOldTasks: (maxAge?: number) => void
}

const defaultConfig: UploadConfig = {
  maxConcurrentUploads: 3,
  maxRetries: 1,
  retryDelay: 2000,
  autoStart: true,
  allowedFileTypes: [
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'application/csv',
  ],
  maxFileSize: 70 * 1024 * 1024, // 70MB
  maxFiles: 5,
}

const initialUploadStoreState: TUploadStoreState = {
  queue: [],
  activeUploads: [],
  isProcessing: false,
  config: defaultConfig,
  lastCleanup: Date.now(),
}

export type TUploadStore = TUploadStoreState & TUploadStoreActions

const generateTaskId = (): string => {
  return `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

const createUploadTask = (file: File): UploadTask => {
  return {
    id: generateTaskId(),
    file,
    name: file.name,
    size: file.size,
    type: file.type,
    status: 'pending',
    progress: 0,
    uploadedBytes: 0,
    speed: 0,
    estimatedTimeRemaining: 0,
    createdAt: Date.now(),
    retryCount: 0,
    maxRetries: defaultConfig.maxRetries,
  }
}

const validateFile = (
  file: File,
  config: UploadConfig
): { valid: boolean; error?: string } => {
  // Check file type
  const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase()
  const allowedExtensions = ['.csv', '.xlsx', '.xls']

  if (
    !config.allowedFileTypes.includes(file.type) &&
    !allowedExtensions.includes(fileExtension)
  ) {
    return {
      valid: false,
      error: `File type not supported. Allowed types: ${allowedExtensions.join(', ')}`,
    }
  }

  // Check file size
  if (file.size > config.maxFileSize) {
    const sizeMB = Math.round(config.maxFileSize / (1024 * 1024))
    return {
      valid: false,
      error: `File size exceeds ${sizeMB}MB limit`,
    }
  }

  return { valid: true }
}

export const createUploadStore: StateCreator<TUploadStore> = (set, get) => ({
  ...initialUploadStoreState,

  addToQueue: (files: File[]) => {
    const state = get()
    const newTaskIds: string[] = []

    // Check if adding files would exceed max files limit (only count active uploads)
    const activeUploads = state.queue.filter((task) =>
      ['pending', 'uploading'].includes(task.status)
    )
    if (activeUploads.length + files.length > state.config.maxFiles) {
      throw new Error(
        `Cannot add files. Maximum ${state.config.maxFiles} active uploads allowed.`
      )
    }

    const newTasks: UploadTask[] = []

    for (const file of files) {
      const validation = validateFile(file, state.config)

      if (validation.valid) {
        const task = createUploadTask(file)
        newTasks.push(task)
        newTaskIds.push(task.id)
      } else {
        // Skip invalid files completely
        continue
      }
    }

    set((state) => ({
      queue: [...state.queue, ...newTasks],
    }))

    return newTaskIds
  },

  removeFromQueue: (taskIds: string[]) => {
    set((state) => ({
      queue: state.queue.filter((task) => !taskIds.includes(task.id)),
      activeUploads: state.activeUploads.filter((id) => !taskIds.includes(id)),
    }))
  },

  clearQueue: () => {
    set(() => ({
      queue: [],
      activeUploads: [],
      isProcessing: false,
    }))
  },

  clearCompleted: () => {
    set((state) => ({
      queue: state.queue.filter(
        (task) => !['completed', 'error'].includes(task.status)
      ),
    }))
  },

  startUpload: (taskId: string) => {
    set((state) => ({
      queue: state.queue.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: 'uploading' as UploadStatus,
              startedAt: Date.now(),
            }
          : task
      ),
      activeUploads: state.activeUploads.includes(taskId)
        ? state.activeUploads
        : [...state.activeUploads, taskId],
    }))
  },

  retryUpload: (taskId: string) => {
    set((state) => ({
      queue: state.queue.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: 'pending' as UploadStatus,
              progress: 0,
              uploadedBytes: 0,
              retryCount: task.retryCount + 1,
              errorMessage: undefined,
            }
          : task
      ),
    }))
  },

  updateUploadProgress: (taskId: string, uploadedBytes: number, speed = 0) => {
    set((state) => ({
      queue: state.queue.map((task) => {
        if (task.id === taskId) {
          const progress = Math.round((uploadedBytes / task.size) * 100)
          const estimatedTimeRemaining =
            speed > 0 ? Math.round((task.size - uploadedBytes) / speed) : 0

          return {
            ...task,
            progress,
            uploadedBytes,
            speed,
            estimatedTimeRemaining,
          }
        }
        return task
      }),
    }))
  },

  updateUploadStatus: (
    taskId: string,
    status: UploadStatus,
    errorMessage?: string
  ) => {
    set((state) => ({
      queue: state.queue.map((task) => {
        if (task.id === taskId) {
          const updates: Partial<UploadTask> = { status }

          if (status === 'completed') {
            updates.progress = 100
            updates.uploadedBytes = task.size
            updates.completedAt = Date.now()
          } else if (status === 'error') {
            updates.errorMessage = errorMessage
          }

          return { ...task, ...updates }
        }
        return task
      }),
      activeUploads: ['completed', 'error'].includes(status)
        ? state.activeUploads.filter((id) => id !== taskId)
        : state.activeUploads,
    }))
  },

  startProcessing: () => {
    set(() => ({ isProcessing: true }))
  },

  stopProcessing: () => {
    set(() => ({ isProcessing: false }))
  },

  updateConfig: (config: Partial<UploadConfig>) => {
    set((state) => ({
      config: { ...state.config, ...config },
    }))
  },

  getUploadStats: () => {
    const state = get()
    const stats: UploadQueueStats = {
      total: state.queue.length,
      pending: 0,
      uploading: 0,
      completed: 0,
      failed: 0,
    }

    state.queue.forEach((task) => {
      switch (task.status) {
        case 'pending':
          stats.pending++
          break
        case 'uploading':
          stats.uploading++
          break
        case 'completed':
          stats.completed++
          break
        case 'error':
          stats.failed++
          break
      }
    })

    return stats
  },

  getTaskById: (taskId: string) => {
    const state = get()
    return state.queue.find((task) => task.id === taskId)
  },

  getTasksByStatus: (status: UploadStatus) => {
    const state = get()
    return state.queue.filter((task) => task.status === status)
  },

  cleanupOldTasks: (maxAge = 24 * 60 * 60 * 1000) => {
    // 24 hours default
    const now = Date.now()

    set((state) => ({
      queue: state.queue.filter((task) => {
        const age = now - task.createdAt
        return age < maxAge || !['completed', 'error'].includes(task.status)
      }),
      lastCleanup: now,
    }))
  },
})
