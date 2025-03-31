import { IconMailPlus, IconUserPlus } from '@tabler/icons-react'
import { useStore } from '@/store'
import { USER_ROLES } from '@/api/user'
import { Button } from '@/components/ui/button'
import { useUsers } from '../context/users-context'

export function UsersPrimaryButtons() {
  const { setOpen } = useUsers()
  const { user, tenant } = useStore.getState()
  const hideInviteButton =
    user?.role === USER_ROLES.admin && tenant?.slug === 'cmrs'

  return (
    <div className='flex gap-2'>
      {!hideInviteButton && (
        <Button
          variant='outline'
          className='space-x-1'
          onClick={() => setOpen('invite')}
        >
          <span>Invite User</span> <IconMailPlus size={18} />
        </Button>
      )}
    </div>
  )
}
