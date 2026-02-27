import { redirect } from '@tanstack/react-router'
import { useStore } from '@/store'
import { USER_ROLES } from '@/api/user/user.types'

type RoleName = (typeof USER_ROLES)[keyof typeof USER_ROLES]

export function requireRoles(allowedRoles: RoleName[]) {
  const { user } = useStore.getState()
  if (!user || !allowedRoles.includes(user.role as RoleName)) {
    throw redirect({ to: '/agent' })
  }
}
