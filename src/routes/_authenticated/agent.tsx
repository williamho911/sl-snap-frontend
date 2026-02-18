import { createFileRoute } from '@tanstack/react-router'
import AMA from '@/features/app/agent'

export const Route = createFileRoute('/_authenticated/agent')({
  component: RouteComponent,
})

function RouteComponent() {
  return <AMA />
}
