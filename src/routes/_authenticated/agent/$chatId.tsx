import { createFileRoute } from '@tanstack/react-router'
import AMA from '@/features/app/agent'

export const Route = createFileRoute('/_authenticated/agent/$chatId')({
  loader: ({ params }) => {
    const { chatId } = params
    return { chatId }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { chatId } = Route.useLoaderData()
  return <AMA initialChatId={chatId} />
}
