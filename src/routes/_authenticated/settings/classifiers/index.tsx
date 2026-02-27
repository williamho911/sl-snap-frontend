import { createFileRoute } from '@tanstack/react-router'
import ClassifierTemplateSettings from '@/features/app/settings/classifier'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute('/_authenticated/settings/classifiers/')({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
  component: RouteComponent,
})

function RouteComponent() {
  return <ClassifierTemplateSettings />
}
