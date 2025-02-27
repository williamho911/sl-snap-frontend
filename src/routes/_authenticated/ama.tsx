import { createFileRoute } from '@tanstack/react-router'
import AMA from '@/features/app/ama'

export const Route = createFileRoute('/_authenticated/ama')({
  component: RouteComponent,
})

function RouteComponent() {
  return <AMA />
}
