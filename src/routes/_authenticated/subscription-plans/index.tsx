import { createFileRoute } from '@tanstack/react-router'
import SubscriptionPlan from '@/features/app/subscription-plan'

export const Route = createFileRoute('/_authenticated/subscription-plans/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <SubscriptionPlan />
}
