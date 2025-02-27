import { createFileRoute } from '@tanstack/react-router'
import User from '@/features/app/user'

export const Route = createFileRoute('/_authenticated/users/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <User />
}
