import type React from 'react'
import { useState, useRef, useCallback } from 'react'
import { UploadTask } from '@/store/upload/types'
import {
  Upload,
  X,
  File,
  CheckCircle,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { useUploadManager } from '@/hooks/use-upload-manager'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import TodoEnhanced from './todo'

interface FileUploadProps {
  className?: string
  onUploadComplete?: (taskIds: string[]) => void
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatTime = (seconds: number): string => {
  if (seconds < 60) return `${Math.round(seconds)}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.round(seconds % 60)
  return `${minutes}m ${remainingSeconds}s`
}

const FileItem = ({ task }: { task: UploadTask }) => {
  const { retryUpload, removeFromQueue } = useUploadManager()

  const getStatusIcon = () => {
    switch (task.status) {
      case 'completed':
        return <CheckCircle className='h-5 w-5 text-green-600' />
      case 'error':
        return <AlertCircle className='h-5 w-5 text-red-600' />
      case 'uploading':
        return <Loader2 className='h-5 w-5 text-blue-600 animate-spin' />
      default:
        return <File className='h-5 w-5 text-gray-400' />
    }
  }

  const getStatusText = () => {
    switch (task.status) {
      case 'pending':
        return 'Pending...'
      case 'uploading':
        return `Uploading... ${task.progress}%`
      case 'completed':
        return 'Complete'
      case 'error':
        return task.errorMessage || 'Error'
      default:
        return 'Unknown'
    }
  }

  return (
    <div className='flex items-center space-x-3 p-3 bg-gray-50 rounded-lg'>
      <div className='flex-shrink-0'>{getStatusIcon()}</div>

      <div className='flex-1 min-w-0'>
        <div className='flex items-center justify-between'>
          <p className='text-sm font-medium text-gray-900 truncate'>
            {task.name}
          </p>
          <span className='text-xs text-gray-500'>
            {formatFileSize(task.size)}
          </span>
        </div>

        <p className='text-xs text-gray-500'>{getStatusText()}</p>

        {task.status === 'uploading' && (
          <div className='mt-2 space-y-1'>
            <Progress value={task.progress} className='h-1' />
            {task.speed > 0 && (
              <div className='flex justify-between text-xs text-gray-400'>
                <span>{formatFileSize(task.speed)}/s</span>
                <span>{formatTime(task.estimatedTimeRemaining)} remaining</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className='flex-shrink-0 flex space-x-1'>
        {task.status === 'error' && (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => retryUpload(task.id)}
            className='h-8 w-8 p-0'
          >
            <RotateCcw className='h-3 w-3' />
          </Button>
        )}

        {(task.status === 'completed' || task.status === 'error') && (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => removeFromQueue([task.id])}
            className='h-8 w-8 p-0'
          >
            <X className='h-3 w-3' />
          </Button>
        )}
      </div>
    </div>
  )
}

export default function FileUploadEnhanced({
  className,
  onUploadComplete,
}: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const { queue, stats, config, addFiles, clearCompleted, clearAll } =
    useUploadManager()

  // Filter queue to show only recent uploads (last hour)
  const recentUploads = queue.filter((task) => {
    const oneHourAgo = Date.now() - 60 * 60 * 1000
    return task.createdAt > oneHourAgo
  })

  const handleFileSelect = useCallback(
    (selectedFiles: FileList | null) => {
      if (!selectedFiles) return

      const filesArray = Array.from(selectedFiles)

      try {
        const taskIds = addFiles(filesArray)
        onUploadComplete?.(taskIds)
      } catch (error) {
        toast({
          title: 'Upload Error',
          description:
            error instanceof Error
              ? error.message
              : 'Failed to add files to upload queue',
          variant: 'destructive',
        })
      }
    },
    [addFiles, onUploadComplete, toast]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
      handleFileSelect(e.dataTransfer.files)
    },
    [handleFileSelect]
  )

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFileSelect(e.target.files)
      // Reset input so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    },
    [handleFileSelect]
  )

  const handleBrowseClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  return (
    <div className={cn('space-y-4', className)}>
      {/* Upload Area */}
      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-8 text-center transition-colors',
          isDragOver
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <Upload className='mx-auto h-12 w-12 text-gray-400' />
        <div className='mt-4'>
          <p className='text-lg font-medium text-gray-900'>
            Drag and drop files here
          </p>
          <p className='mt-1 text-sm text-gray-600'>
            or{' '}
            <button
              type='button'
              onClick={handleBrowseClick}
              className='text-blue-600 hover:text-blue-500 font-medium'
            >
              browse to upload
            </button>
          </p>
          <p className='mt-2 text-xs text-gray-500'>
            Supports CSV, XLSX, XLS files up to{' '}
            {Math.round(config.maxFileSize / (1024 * 1024))}MB each. Maximum{' '}
            {config.maxFiles} files.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type='file'
          multiple
          accept={config.allowedFileTypes.join(',') + ',.csv,.xlsx,.xls'}
          onChange={handleFileInputChange}
          className='hidden'
        />
      </div>

      {/* Upload Stats */}
      {recentUploads.length > 0 && (
        <div className='bg-gray-50 rounded-lg p-4'>
          <div className='flex items-center justify-between mb-3'>
            <h3 className='text-sm font-medium text-gray-900'>
              Recent Uploads ({recentUploads.length})
            </h3>
            <div className='flex space-x-2'>
              {stats.completed > 0 && (
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={clearCompleted}
                  className='text-xs'
                >
                  Clear Completed
                </Button>
              )}
              <Button
                variant='ghost'
                size='sm'
                onClick={clearAll}
                className='text-xs'
              >
                Clear All
              </Button>
            </div>
          </div>

          {/* Overall Progress */}
          {(stats.pending > 0 || stats.uploading > 0) && (
            <div className='mb-4 p-3 bg-white rounded border'>
              <div className='flex justify-between text-sm mb-2'>
                <span>Overall Progress</span>
                <span>
                  {stats.completed} of {recentUploads.length} completed
                </span>
              </div>
              <Progress
                value={
                  recentUploads.length > 0
                    ? (stats.completed / recentUploads.length) * 100
                    : 0
                }
                className='h-2'
              />
              <div className='flex justify-between text-xs text-gray-500 mt-1'>
                <span>
                  {stats.uploading} uploading, {stats.pending} pending
                </span>
                {stats.failed > 0 && (
                  <span className='text-red-600'>{stats.failed} failed</span>
                )}
              </div>
            </div>
          )}

          {/* File List */}
          <div className='space-y-2'>
            {recentUploads.map((task) => (
              <FileItem key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}
      <hr/>
      <TodoEnhanced />
    </div>
  )
}
