import { createFileRoute, redirect } from '@tanstack/react-router'
import SubscriptionHistory from '@/features/app/subscription-history'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'
import { useStore } from '@/store'

export const Route = createFileRoute(
  '/_authenticated/subscriptions/$tenantId/history'
)({
  beforeLoad: ({ params }) => {
    requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin])

    const { user, tenant } = useStore.getState()
    if (user?.role === USER_ROLES.user_admin && tenant?.id !== params.tenantId) {
      throw redirect({ to: '/agent' })
    }
  },
  loader: ({ params }) => {
    const { tenantId } = params

    return {
      tenantId,
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const data: { tenantId: string } = Route.useLoaderData()

  return <SubscriptionHistory tenantId={data.tenantId} />
}
