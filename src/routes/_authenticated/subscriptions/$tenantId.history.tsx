import { createFileRoute } from '@tanstack/react-router'
import SubscriptionHistory from '@/features/app/subscription-history'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute(
  '/_authenticated/subscriptions/$tenantId/history'
)({
  beforeLoad: () => requireRoles([USER_ROLES.superuser]),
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
