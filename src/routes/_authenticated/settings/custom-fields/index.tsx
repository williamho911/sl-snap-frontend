import { createFileRoute } from '@tanstack/react-router'
import CustomFieldSettings from '@/features/app/settings/custom-fields'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute('/_authenticated/settings/custom-fields/')(
  {
    beforeLoad: () => requireRoles([USER_ROLES.superuser]),
    component: RouteComponent,
  }
)

function RouteComponent() {
  return <CustomFieldSettings />
}
