import { createFileRoute } from '@tanstack/react-router'
import ReplyRecommendation from '@/features/app/reply-recommendation'

export const Route = createFileRoute('/_authenticated/reply-recommendation')({
  component: RouteComponent,
})

function RouteComponent() {
  return <ReplyRecommendation />
}
