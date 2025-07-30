import { useEffect, useRef, useMemo, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { UploadManagerService } from '@/services/upload-manager'
import { useStore } from '@/store/store'
import {
  UploadTask,
  UploadStatus,
  UploadQueueStats,
} from '@/store/upload/types'

export const useUploadManager = () => {
  const uploadManagerRef = useRef<UploadManagerService | null>(null)
  const queryClient = useQueryClient()

  // Get current tenant
  const tenant = useStore((state) => state.tenant)
  const tenantId = tenant?.id || 'default'

  // Store selectors - tenant-specific, using useStore with stable selectors
  const tenantQueues = useStore((state) => state.tenantQueues)
  const tenantActiveUploads = useStore((state) => state.tenantActiveUploads)
  const isProcessing = useStore((state) => state.isProcessing)
  const config = useStore((state) => state.config)

  // Derive tenant-specific data from stable selectors
  const queue = tenantQueues[tenantId] || []
  const activeUploads = tenantActiveUploads[tenantId] || []

  // Store actions
  const getUploadStats = useStore((state) => state.getUploadStats)
  const getTaskById = useStore((state) => state.getTaskById)
  const getTasksByStatus = useStore((state) => state.getTasksByStatus)

  useEffect(() => {
    // Initialize upload manager on first use
    try {
      if (!uploadManagerRef.current) {
        uploadManagerRef.current = UploadManagerService.getInstance()
        uploadManagerRef.current.setQueryClient(queryClient)
        uploadManagerRef.current.recoverUploads()
      }
    } catch {
      // Failed to initialize upload manager, try fallback
      try {
        uploadManagerRef.current = UploadManagerService.getInstance()
        uploadManagerRef.current.setQueryClient(queryClient)
      } catch {
        // Failed to create upload manager fallback
      }
    }

    return () => {
      // Don't destroy on unmount as we want persistence
      // Only destroy when the app is truly closing
    }
  }, [queryClient])

  // Upload control methods - memoized to prevent recreation
  const addFiles = useCallback((files: File[]): string[] => {
    if (!uploadManagerRef.current) {
      uploadManagerRef.current = UploadManagerService.getInstance()
      uploadManagerRef.current.setQueryClient(queryClient)
    }
    return uploadManagerRef.current.addFiles(files, tenantId)
  }, [tenantId, queryClient])

  const retryUpload = useCallback((taskId: string) => {
    uploadManagerRef.current?.retryUpload(taskId, tenantId)
  }, [tenantId])

  const removeFromQueue = useCallback((taskIds: string[]) => {
    uploadManagerRef.current?.removeFromQueue(taskIds, tenantId)
  }, [tenantId])

  const clearCompleted = useCallback(() => {
    uploadManagerRef.current?.clearCompleted(tenantId)
  }, [tenantId])

  const clearAll = useCallback(() => {
    uploadManagerRef.current?.clearAll(tenantId)
  }, [tenantId])

  // Computed values with safe defaults - memoized to prevent re-computation
  const stats: UploadQueueStats = useMemo(() => ({
    total: queue.length,
    pending: queue.filter(task => task.status === 'pending').length,
    uploading: queue.filter(task => task.status === 'uploading').length,
    completed: queue.filter(task => task.status === 'completed').length,
    failed: queue.filter(task => task.status === 'error').length,
  }), [queue])

  const hasActiveUploads = useMemo(() => activeUploads.length > 0, [activeUploads])
  const hasUploads = useMemo(() => queue.length > 0, [queue])
  const activeUploadsCount = useMemo(() => stats.pending + stats.uploading, [stats])
  const maxFiles = config?.maxFiles || 5

  // Memoize the entire return object to prevent recreation
  return useMemo(() => ({
    // State
    queue,
    activeUploads,
    isProcessing: isProcessing || false,
    config,
    stats,
    hasActiveUploads,
    hasUploads,
    activeUploadsCount,
    maxFiles,

    // Actions
    addFiles,
    retryUpload,
    removeFromQueue,
    clearCompleted,
    clearAll,

    // Queries - provide inline functions for consistency
    getTaskById: (taskId: string) => queue.find(task => task.id === taskId),
    getTasksByStatus: (status: UploadStatus) => queue.filter(task => task.status === status),
  }), [
    queue,
    activeUploads,
    isProcessing,
    config,
    stats,
    hasActiveUploads,
    hasUploads,
    activeUploadsCount,
    maxFiles,
    addFiles,
    retryUpload,
    removeFromQueue,
    clearCompleted,
    clearAll,
  ])
}

// Hook for specific upload task
export const useUploadTask = (taskId: string): UploadTask | undefined => {
  const tenant = useStore((state) => state.tenant)
  const tenantQueues = useStore((state) => state.tenantQueues)
  const tenantId = tenant?.id || 'default'
  const queue = tenantQueues[tenantId] || []
  return queue.find((task) => task.id === taskId)
}

// Hook for tasks by status
export const useUploadsByStatus = (status: UploadStatus): UploadTask[] => {
  const tenant = useStore((state) => state.tenant)
  const tenantQueues = useStore((state) => state.tenantQueues)
  const tenantId = tenant?.id || 'default'
  const queue = tenantQueues[tenantId] || []
  return queue.filter((task) => task.status === status)
}
