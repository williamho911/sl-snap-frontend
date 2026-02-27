import { createFileRoute } from '@tanstack/react-router'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute('/_authenticated/tenant-settings')({
  beforeLoad: () => requireRoles([USER_ROLES.superuser]),
})
