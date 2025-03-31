import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/subscriptions/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/_authenticated/subscriptions/"!</div>
}
