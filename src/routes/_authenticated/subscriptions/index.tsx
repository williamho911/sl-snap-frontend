import { createFileRoute } from '@tanstack/react-router'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute('/_authenticated/subscriptions/')({
  beforeLoad: () => requireRoles([USER_ROLES.superuser]),
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/_authenticated/subscriptions/"!</div>
}
