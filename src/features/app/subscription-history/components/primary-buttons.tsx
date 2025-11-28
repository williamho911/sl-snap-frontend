import { useNavigate } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'

export function SubscriptionHistoryPrimaryButtons() {
  const navigate = useNavigate()
  const handleClick = async () => {
    await navigate({ to: '/tenants' })
  }

  return (
    <div className='flex gap-2'>
      <Button variant='outline' className='space-x-1' onClick={handleClick}>
        <ChevronLeft className='h-4 w-4' /> <span>Back to Tenants</span>
      </Button>
    </div>
  )
}
