import { createFileRoute } from '@tanstack/react-router'
import DocumentSettings from '@/features/app/settings/document'

export const Route = createFileRoute('/_authenticated/settings/documents/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <DocumentSettings />
}
