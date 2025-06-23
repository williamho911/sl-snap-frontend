import { useState } from 'react'
import { UploadTask } from '@/store/upload/types'
import { Upload, X, RotateCcw, Check, AlertCircle } from 'lucide-react'
import { useUploadManager } from '@/hooks/use-upload-manager'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'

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

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed':
      return <Check className='h-4 w-4 text-green-600' />
    case 'error':
      return <AlertCircle className='h-4 w-4 text-red-600' />
    case 'uploading':
      return <Upload className='h-4 w-4 text-blue-600 animate-pulse' />
    default:
      return <Upload className='h-4 w-4 text-gray-400' />
  }
}

const UploadTaskItem = ({ task }: { task: UploadTask }) => {
  const { retryUpload, removeFromQueue } = useUploadManager()

  const handleAction = (action: string) => {
    switch (action) {
      case 'retry':
        retryUpload(task.id)
        break
      case 'remove':
        removeFromQueue([task.id])
        break
    }
  }

  return (
    <div className='flex items-center space-x-3 p-3 border-b last:border-b-0'>
      <div className='flex-shrink-0'>{getStatusIcon(task.status)}</div>

      <div className='flex-1 min-w-0'>
        <div className='flex items-center justify-between'>
          <p className='text-sm font-medium text-gray-900 truncate'>
            {task.name}
          </p>
          <div className='text-xs text-gray-500'>
            {formatFileSize(task.size)}
          </div>
        </div>

        {task.status === 'uploading' && (
          <div className='mt-1 space-y-1'>
            <Progress value={task.progress} className='h-1' />
            <div className='flex justify-between text-xs text-gray-500'>
              <span>{task.progress}%</span>
              {task.speed > 0 && (
                <span>
                  {formatFileSize(task.speed)}/s •{' '}
                  {formatTime(task.estimatedTimeRemaining)} left
                </span>
              )}
            </div>
          </div>
        )}

        {task.status === 'error' && task.errorMessage && (
          <p className='mt-1 text-xs text-red-600'>{task.errorMessage}</p>
        )}
      </div>

      <div className='flex-shrink-0 flex space-x-1'>
        {task.status === 'error' && (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => handleAction('retry')}
            className='h-8 w-8 p-0'
          >
            <RotateCcw className='h-3 w-3' />
          </Button>
        )}

        {['completed', 'error'].includes(task.status) && (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => handleAction('remove')}
            className='h-8 w-8 p-0'
          >
            <X className='h-3 w-3' />
          </Button>
        )}
      </div>
    </div>
  )
}

export const UploadProgressIndicator = () => {
  const [isOpen, setIsOpen] = useState(false)

  const {
    queue,
    stats,
    hasUploads,
    hasActiveUploads,
    clearCompleted,
    clearAll,
  } = useUploadManager()

  // Early return if no uploads
  if (!hasUploads) return null

  try {
    const overallProgress =
      queue.length > 0 ? Math.round((stats.completed / queue.length) * 100) : 0

    return (
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button variant='ghost' size='sm' className='relative'>
            <Upload
              className={`h-4 w-4 ${hasActiveUploads ? 'animate-pulse text-blue-600' : ''}`}
            />
            {stats.uploading > 0 && (
              <Badge
                variant='secondary'
                className='absolute -top-1 -right-1 h-5 w-5 p-0 text-xs flex items-center justify-center'
              >
                {stats.uploading}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent className='w-96 p-0' align='end'>
          <div className='p-4 border-b'>
            <div className='flex items-center justify-between'>
              <h3 className='font-medium'>Uploads</h3>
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

            <div className='mt-3 space-y-2'>
              <div className='flex justify-between text-sm'>
                <span>Overall Progress</span>
                <span>{overallProgress}%</span>
              </div>
              <Progress value={overallProgress} className='h-2' />

              <div className='flex justify-between text-xs text-gray-500'>
                <span>
                  {stats.completed} completed, {stats.uploading} uploading,{' '}
                  {stats.pending} pending
                </span>
                {stats.failed > 0 && (
                  <span className='text-red-600'>{stats.failed} failed</span>
                )}
              </div>
            </div>
          </div>

          <ScrollArea className='max-h-96'>
            {queue.length === 0 ? (
              <div className='p-8 text-center text-gray-500'>No uploads</div>
            ) : (
              <div>
                {queue.map((task) => (
                  <UploadTaskItem key={task.id} task={task} />
                ))}
              </div>
            )}
          </ScrollArea>
        </PopoverContent>
      </Popover>
    )
  } catch {
    // Failed to render upload progress indicator
    return null
  }
}
