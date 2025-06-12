import type React from 'react'
import { useState, useRef, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Upload,
  X,
  File,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import {
  GET_PAGINATED_DOCUMENT_QUERY_KEY,
  useCreateDocumentMutation,
} from '@/api/document'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'

type FileStatus = 'uploading' | 'complete' | 'error'

interface UploadedFile {
  id: string
  name: string
  size: number
  type: string
  progress: number
  status: FileStatus
  url?: string
  errorMessage?: string
  showToast?: boolean // Flag to track if toast has been shown
  file: File
}

const MAX_FILES = 5
const MAX_FILE_SIZE = 70 * 1024 * 1024 // 70MB in bytes

// Allowed file types
const ALLOWED_FILE_TYPES = [
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'application/csv',
]

// Allowed file extensions
const ALLOWED_FILE_EXTENSIONS = ['.csv', '.xlsx', '.xls']

export default function FileUpload() {
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const { mutateAsync } = useCreateDocumentMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY],
      })
    },
  })

  // Handle toast notifications for file status changes
  useEffect(() => {
    files.forEach((file) => {
      if (file.showToast) {
        if (
          file.status === 'error' &&
          file.errorMessage === 'File exceeds 40MB limit'
        ) {
          toast({
            variant: 'destructive',
            title: 'File too large',
            description: `${file.name} exceeds the 40MB size limit.`,
          })
        } else if (file.status === 'error') {
          toast({
            variant: 'destructive',
            title: 'Upload failed',
            description: `Failed to upload ${file.name}.`,
          })
        } else if (file.status === 'complete') {
          toast({
            title: 'Upload complete',
            description: `${file.name} has been uploaded successfully.`,
          })
        }

        // Mark toast as shown
        setFiles((prev) =>
          prev.map((f) => (f.id === file.id ? { ...f, showToast: false } : f))
        )
      }
    })
  }, [files, toast])

  // Handle file limit exceeded toast
  const handleFileLimitExceeded = () => {
    toast({
      variant: 'destructive',
      title: 'File limit exceeded',
      description: `You can only upload a maximum of ${MAX_FILES} files.`,
    })
  }

  // Validate file type
  const isValidFileType = (file: File): boolean => {
    const fileType = file.type
    const fileExtension = `.${file.name.split('.').pop()?.toLowerCase()}`

    return (
      ALLOWED_FILE_TYPES.includes(fileType) ||
      ALLOWED_FILE_EXTENSIONS.includes(fileExtension)
    )
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)

    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files)
    }
  }

  const handleFiles = (fileList: FileList) => {
    // Check if adding these files would exceed the maximum
    if (files.length + fileList.length > MAX_FILES) {
      handleFileLimitExceeded()
      return
    }

    const newFiles = Array.from(fileList).map((file) => {
      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        return {
          id: Math.random().toString(36).substring(2, 9),
          name: file.name,
          size: file.size,
          type: file.type,
          progress: 100,
          status: 'error' as FileStatus,
          errorMessage: 'File exceeds 40MB limit',
          showToast: true,
          file,
        }
      }

      // Check file type
      if (!isValidFileType(file)) {
        return {
          id: Math.random().toString(36).substring(2, 9),
          name: file.name,
          size: file.size,
          type: file.type,
          progress: 100,
          status: 'error' as FileStatus,
          errorMessage: 'Invalid file type',
          showToast: true,
          file,
        }
      }

      return {
        id: Math.random().toString(36).substring(2, 9),
        name: file.name,
        size: file.size,
        type: file.type,
        progress: 0,
        status: 'uploading' as FileStatus,
        showToast: false,
        file,
      }
    })

    setFiles((prev) => [...prev, ...newFiles])

    // Only simulate upload for files that don't exceed size limit
    // newFiles.forEach((file) => {
    //   if (file.status !== 'error') {
    //     simulateFileUpload(file.id)
    //   }
    // })

    // Start uploading files that don't exceed size limit
    newFiles.forEach(async (fileObj) => {
      console.log('File Object', fileObj)
      if (fileObj.status !== 'error') {
        // uploadMutation.mutate(fileObj.file)
        const response = await mutateAsync({
          file: fileObj.file,
          fileId: fileObj.id,
        })
        console.log('File update status', response)
        setFiles((prev) => {
          const updatedFiles = prev.map((file) => {
            if (file.id === response[0].fileUUID) {
              return {
                ...file,
                status: 'complete',
                showToast: true,
              }
            }
            return file
          })

          return updatedFiles
        })
      }
    })
  }

  const simulateFileUpload = (fileId: string) => {
    let progress = 0
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 10) + 5

      if (progress >= 100) {
        clearInterval(interval)
        progress = 100

        setFiles((prev) => {
          const updatedFiles = prev.map((file) => {
            if (file.id === fileId) {
              const isError = Math.random() > 0.9
              return {
                ...file,
                progress,
                status: isError ? 'error' : 'complete',
                showToast: true,
              }
            }
            return file
          })

          return updatedFiles
        })
      } else {
        setFiles((prev) =>
          prev.map((file) =>
            file.id === fileId ? { ...file, progress } : file
          )
        )
      }
    }, 300)
  }

  const removeFile = (fileId: string) => {
    setFiles((prev) => prev.filter((file) => file.id !== fileId))
  }

  const triggerFileInput = () => {
    fileInputRef.current?.click()
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return (
      Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    )
  }

  const retryUpload = (fileId: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId
          ? { ...f, progress: 0, status: 'uploading', showToast: false }
          : f
      )
    )
    simulateFileUpload(fileId)
  }

  return (
    <div className='w-full max-w-3xl mx-auto'>
      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-2 text-center cursor-pointer transition-colors',
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-gray-300 hover:border-primary/50'
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerFileInput}
      >
        <input
          type='file'
          ref={fileInputRef}
          className='hidden'
          onChange={handleFileInputChange}
          multiple
        />

        <div className='flex flex-col items-center justify-center gap-2'>
          <Upload className='h-12 w-12 text-muted-foreground mb-2' />
          <h3 className='text-lg font-medium'>
            Drag and drop files here or click to browse
          </h3>
          <p className='text-sm text-muted-foreground'>
            Support for images, documents, videos, and more
          </p>
          <p className='text-sm text-muted-foreground'>
            Maximum {MAX_FILES} files, up to 40MB each
          </p>
          <p className='text-sm font-medium'>
            {files.length} of {MAX_FILES} files uploaded
          </p>
          <Button
            variant='outline'
            className='mt-4'
            onClick={(e) => {
              e.stopPropagation()
              triggerFileInput()
            }}
            disabled={files.length >= MAX_FILES}
          >
            Select Files
          </Button>
        </div>
      </div>

      {files.length > 0 && (
        <div className='mt-8'>
          <h3 className='text-lg font-medium mb-4'>Uploaded Files</h3>
          <div className='space-y-4'>
            {files.map((file) => (
              <div key={file.id} className='border rounded-lg p-4'>
                <div className='flex items-center justify-between mb-2'>
                  <div className='flex items-center gap-3'>
                    <File className='h-6 w-6 text-muted-foreground' />
                    <div>
                      <p className='font-medium truncate max-w-[200px] sm:max-w-[300px]'>
                        {file.name}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <div className='flex items-center gap-2'>
                    {file.status === 'uploading' && (
                      <Loader2 className='h-5 w-5 text-primary animate-spin' />
                    )}
                    {file.status === 'complete' && (
                      <CheckCircle className='h-5 w-5 text-green-500' />
                    )}
                    {file.status === 'error' && (
                      <AlertCircle className='h-5 w-5 text-red-500' />
                    )}
                    <Button
                      variant='ghost'
                      size='icon'
                      onClick={(e) => {
                        e.stopPropagation()
                        removeFile(file.id)
                      }}
                    >
                      <X className='h-4 w-4' />
                    </Button>
                  </div>
                </div>

                <div className='flex justify-between mt-2'>
                  <span className='text-xs text-muted-foreground'>
                    {file.status === 'complete' ? (
                      'Upload complete'
                    ) : file.status === 'error' ? (
                      <span className='text-xs text-red-500'>
                        {file.errorMessage || 'Upload failed'}
                      </span>
                    ) : (
                      'Uploading...'
                    )}
                  </span>
                  {file.status === 'error' && (
                    <Button
                      variant='ghost'
                      size='sm'
                      className='text-xs h-auto py-0 px-2'
                      onClick={(e) => {
                        e.stopPropagation()
                        retryUpload(file.id)
                      }}
                    >
                      Retry
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
