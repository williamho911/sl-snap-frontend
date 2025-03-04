import { createFileRoute } from '@tanstack/react-router'
import Tenant from '@/features/app/tenant'

export const Route = createFileRoute('/_authenticated/tenants/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <Tenant />
}
