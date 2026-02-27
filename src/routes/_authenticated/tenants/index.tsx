import { createFileRoute } from '@tanstack/react-router'
import Tenant from '@/features/app/tenant'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute('/_authenticated/tenants/')({
  beforeLoad: () => requireRoles([USER_ROLES.superuser]),
  component: RouteComponent,
})

function RouteComponent() {
  return <Tenant />
}
