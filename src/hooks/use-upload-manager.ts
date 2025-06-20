import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useStore } from '@/store/store'
import { UploadManagerService } from '@/services/upload-manager'
import { UploadTask, UploadStatus, UploadQueueStats } from '@/store/upload/types'

export const useUploadManager = () => {
  const uploadManagerRef = useRef<UploadManagerService | null>(null)
  const queryClient = useQueryClient()
  
  // Store selectors
  const queue = useStore((state) => state.queue)
  const activeUploads = useStore((state) => state.activeUploads)
  const isProcessing = useStore((state) => state.isProcessing)
  const config = useStore((state) => state.config)
  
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

  // Upload control methods
  const addFiles = (files: File[]): string[] => {
    if (!uploadManagerRef.current) {
      uploadManagerRef.current = UploadManagerService.getInstance()
      uploadManagerRef.current.setQueryClient(queryClient)
    }
    return uploadManagerRef.current.addFiles(files)
  }


  const retryUpload = (taskId: string) => {
    uploadManagerRef.current?.retryUpload(taskId)
  }

  const removeFromQueue = (taskIds: string[]) => {
    uploadManagerRef.current?.removeFromQueue(taskIds)
  }

  const clearCompleted = () => {
    uploadManagerRef.current?.clearCompleted()
  }

  const clearAll = () => {
    uploadManagerRef.current?.clearAll()
  }

  // Computed values with safe defaults
  const stats: UploadQueueStats = getUploadStats?.() || {
    total: 0,
    pending: 0,
    uploading: 0,
    completed: 0,
    failed: 0,
  }
  const hasActiveUploads = activeUploads?.length > 0 || false
  const hasUploads = queue?.length > 0 || false
  const activeUploadsCount = (stats.pending + stats.uploading) || 0
  const maxFiles = config?.maxFiles || 5

  return {
    // State
    queue: queue || [],
    activeUploads: activeUploads || [],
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
    
    // Queries
    getTaskById,
    getTasksByStatus,
  }
}

// Hook for specific upload task
export const useUploadTask = (taskId: string): UploadTask | undefined => {
  return useStore((state) => state.getTaskById(taskId))
}

// Hook for tasks by status
export const useUploadsByStatus = (status: UploadStatus): UploadTask[] => {
  return useStore((state) => state.getTasksByStatus(status))
}