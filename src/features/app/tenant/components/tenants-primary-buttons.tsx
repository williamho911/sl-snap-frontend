import { IconBuildingPlus } from '@tabler/icons-react'
import { useStore } from '@/store'
import { USER_ROLES } from '@/api/user'
import { Button } from '@/components/ui/button'
import { useTenants } from '../context/tenants-context'

export function TenantsPrimaryButtons() {
  const { setOpen } = useTenants()
  const { user } = useStore.getState()

  // Only superusers can add tenants
  if (user?.role !== USER_ROLES.superuser) {
    return null
  }

  return (
    <div className='flex gap-2'>
      <Button
        variant='outline'
        className='space-x-1'
        onClick={() => setOpen('add')}
      >
        <span>Add Client</span> <IconBuildingPlus size={18} />
      </Button>
    </div>
  )
}
