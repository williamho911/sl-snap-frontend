import { AlertTriangle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface WarningButtonProps {
  message: string
  // onClose: () => void
}

export default function WarningButton({ message }: WarningButtonProps) {
  return (
    <Button
      variant='outline'
      size='sm'
      className='border border-yellow-300 bg-yellow-50 hover:bg-yellow-100 dark:border-yellow-700 dark:bg-yellow-950/50 dark:hover:bg-yellow-900/50 text-yellow-800 dark:text-yellow-300 flex items-center gap-2 px-3 py-1'
    >
      <AlertTriangle className='h-4 w-4' />
      <span>{message}</span>
      {/*<X*/}
      {/*    className="h-4 w-4 cursor-pointer ml-1"*/}
      {/*    onClick={(e) => {*/}
      {/*        e.preventDefault()*/}
      {/*        e.stopPropagation()*/}
      {/*    }}*/}
      {/*    aria-label="Close"*/}
      {/*/>*/}
    </Button>
  )
}
