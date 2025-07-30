import { createLazyFileRoute } from '@tanstack/react-router'
import ClassificationSchemas from '@/features/app/tenant-settings/classification-schemas'

export const Route = createLazyFileRoute(
  '/_authenticated/tenant-settings/classification-schemas/'
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <ClassificationSchemas />
}
