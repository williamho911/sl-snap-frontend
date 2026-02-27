import { createFileRoute } from '@tanstack/react-router'
import User from '@/features/app/user'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute('/_authenticated/users/')({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
  component: RouteComponent,
})

function RouteComponent() {
  return <User />
}
