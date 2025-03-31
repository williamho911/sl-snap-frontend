import { createFileRoute } from '@tanstack/react-router'
import SubscriptionHistory from '@/features/app/subscription-history'

export const Route = createFileRoute(
  '/_authenticated/subscriptions/$tenantId/history'
)({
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
