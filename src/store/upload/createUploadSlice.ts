import { type StateCreator } from 'zustand'
import {
  UploadTask,
  UploadStatus,
  UploadConfig,
  UploadQueueStats,
} from './types'

export type TUploadStoreState = {
  tenantQueues: Record<string, UploadTask[]> // keyed by tenant ID
  tenantActiveUploads: Record<string, string[]> // keyed by tenant ID
  isProcessing: boolean
  config: UploadConfig
  lastCleanup: number
}

export type TUploadStoreActions = {
  // Queue management
  addToQueue: (files: File[], tenantId: string) => string[]
  removeFromQueue: (taskIds: string[], tenantId: string) => void
  clearQueue: (tenantId: string) => void
  clearCompleted: (tenantId: string) => void

  // Upload control
  startUpload: (taskId: string, tenantId: string) => void
  retryUpload: (taskId: string, tenantId: string) => void

  // Status updates
  updateUploadProgress: (
    taskId: string,
    tenantId: string,
    uploadedBytes: number,
    speed?: number
  ) => void
  updateUploadStatus: (
    taskId: string,
    tenantId: string,
    status: UploadStatus,
    errorMessage?: string
  ) => void

  // Processing control
  startProcessing: () => void
  stopProcessing: () => void

  // Config management
  updateConfig: (config: Partial<UploadConfig>) => void

  // Utility functions
  getUploadStats: (tenantId: string) => UploadQueueStats
  getTaskById: (taskId: string, tenantId: string) => UploadTask | undefined
  getTasksByStatus: (status: UploadStatus, tenantId: string) => UploadTask[]
  getTenantQueue: (tenantId: string) => UploadTask[]
  getTenantActiveUploads: (tenantId: string) => string[]

  // Cleanup
  cleanupOldTasks: (tenantId: string, maxAge?: number) => void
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
  tenantQueues: {},
  tenantActiveUploads: {},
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

// Helper function to get tenant queue
const getTenantQueue = (state: TUploadStoreState, tenantId: string): UploadTask[] => {
  return state.tenantQueues[tenantId] || []
}

// Helper function to get tenant active uploads
const getTenantActiveUploads = (state: TUploadStoreState, tenantId: string): string[] => {
  return state.tenantActiveUploads[tenantId] || []
}

export const createUploadStore: StateCreator<TUploadStore> = (set, get) => ({
  ...initialUploadStoreState,

  addToQueue: (files: File[], tenantId: string) => {
    const state = get()
    const newTaskIds: string[] = []

    // Get tenant-specific queue
    const tenantQueue = getTenantQueue(state, tenantId)

    // Check if adding files would exceed max files limit (only count active uploads)
    const activeUploads = tenantQueue.filter((task) =>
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
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: [...getTenantQueue(state, tenantId), ...newTasks],
      },
    }))

    return newTaskIds
  },

  removeFromQueue: (taskIds: string[], tenantId: string) => {
    set((state) => ({
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: getTenantQueue(state, tenantId).filter((task) => !taskIds.includes(task.id)),
      },
      tenantActiveUploads: {
        ...state.tenantActiveUploads,
        [tenantId]: getTenantActiveUploads(state, tenantId).filter((id) => !taskIds.includes(id)),
      },
    }))
  },

  clearQueue: (tenantId: string) => {
    set((state) => ({
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: [],
      },
      tenantActiveUploads: {
        ...state.tenantActiveUploads,
        [tenantId]: [],
      },
      isProcessing: false,
    }))
  },

  clearCompleted: (tenantId: string) => {
    set((state) => ({
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: getTenantQueue(state, tenantId).filter(
          (task) => !['completed', 'error'].includes(task.status)
        ),
      },
    }))
  },

  startUpload: (taskId: string, tenantId: string) => {
    set((state) => ({
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: getTenantQueue(state, tenantId).map((task) =>
          task.id === taskId
            ? {
                ...task,
                status: 'uploading' as UploadStatus,
                startedAt: Date.now(),
              }
            : task
        ),
      },
      tenantActiveUploads: {
        ...state.tenantActiveUploads,
        [tenantId]: getTenantActiveUploads(state, tenantId).includes(taskId)
          ? getTenantActiveUploads(state, tenantId)
          : [...getTenantActiveUploads(state, tenantId), taskId],
      },
    }))
  },

  retryUpload: (taskId: string, tenantId: string) => {
    set((state) => ({
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: getTenantQueue(state, tenantId).map((task) =>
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
      },
    }))
  },

  updateUploadProgress: (taskId: string, tenantId: string, uploadedBytes: number, speed = 0) => {
    set((state) => ({
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: getTenantQueue(state, tenantId).map((task) => {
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
      },
    }))
  },

  updateUploadStatus: (
    taskId: string,
    tenantId: string,
    status: UploadStatus,
    errorMessage?: string
  ) => {
    set((state) => ({
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: getTenantQueue(state, tenantId).map((task) => {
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
      },
      tenantActiveUploads: {
        ...state.tenantActiveUploads,
        [tenantId]: ['completed', 'error'].includes(status)
          ? getTenantActiveUploads(state, tenantId).filter((id) => id !== taskId)
          : getTenantActiveUploads(state, tenantId),
      },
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

  getUploadStats: (tenantId: string) => {
    const state = get()
    const tenantQueue = getTenantQueue(state, tenantId)
    const stats: UploadQueueStats = {
      total: tenantQueue.length,
      pending: 0,
      uploading: 0,
      completed: 0,
      failed: 0,
    }

    tenantQueue.forEach((task) => {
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

  getTaskById: (taskId: string, tenantId: string) => {
    const state = get()
    return getTenantQueue(state, tenantId).find((task) => task.id === taskId)
  },

  getTasksByStatus: (status: UploadStatus, tenantId: string) => {
    const state = get()
    return getTenantQueue(state, tenantId).filter((task) => task.status === status)
  },

  getTenantQueue: (tenantId: string) => {
    const state = get()
    return getTenantQueue(state, tenantId)
  },

  getTenantActiveUploads: (tenantId: string) => {
    const state = get()
    return getTenantActiveUploads(state, tenantId)
  },

  cleanupOldTasks: (tenantId: string, maxAge = 24 * 60 * 60 * 1000) => {
    // 24 hours default
    const now = Date.now()

    set((state) => ({
      tenantQueues: {
        ...state.tenantQueues,
        [tenantId]: getTenantQueue(state, tenantId).filter((task) => {
          const age = now - task.createdAt
          return age < maxAge || !['completed', 'error'].includes(task.status)
        }),
      },
      lastCleanup: now,
    }))
  },
})
