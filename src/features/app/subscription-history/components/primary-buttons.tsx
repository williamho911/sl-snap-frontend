import { useNavigate } from '@tanstack/react-router'
import { IconLeft } from 'react-day-picker'
import { Button } from '@/components/ui/button.tsx'

export function SubscriptionHistoryPrimaryButtons() {
  const navigate = useNavigate()
  const handleClick = async () => {
    await navigate({ to: '/tenants' })
  }

  return (
    <div className='flex gap-2'>
      <Button variant='outline' className='space-x-1' onClick={handleClick}>
        <IconLeft size={18} /> <span>Back to Tenants</span>
      </Button>
    </div>
  )
}
