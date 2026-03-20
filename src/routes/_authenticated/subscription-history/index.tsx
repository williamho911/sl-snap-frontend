import { createFileRoute } from '@tanstack/react-router'
import SubscriptionHistory from '@/features/app/subscription-history'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'
import { useStore } from '@/store'

export const Route = createFileRoute('/_authenticated/subscription-history/')({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
  component: RouteComponent,
})

function RouteComponent() {
  const tenant = useStore((state) => state.tenant)

  if (!tenant?.id) return <>No tenant found</>

  return <SubscriptionHistory tenantId={tenant.id} showBackButton={false} />
}
