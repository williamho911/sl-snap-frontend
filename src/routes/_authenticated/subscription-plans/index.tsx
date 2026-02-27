import { createFileRoute } from '@tanstack/react-router'
import SubscriptionPlan from '@/features/app/subscription-plan'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute('/_authenticated/subscription-plans/')({
  beforeLoad: () => requireRoles([USER_ROLES.superuser]),
  component: RouteComponent,
})

function RouteComponent() {
  return <SubscriptionPlan />
}
