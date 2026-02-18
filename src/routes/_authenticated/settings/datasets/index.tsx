import { createFileRoute } from '@tanstack/react-router'
import DocumentSettings from '@/features/app/settings/dataset'

export const Route = createFileRoute('/_authenticated/settings/datasets/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <DocumentSettings />
}
