import { createLazyFileRoute } from '@tanstack/react-router'
import Users from '@/features/app/user'

export const Route = createLazyFileRoute('/_authenticated/users/')({
  component: Users,
})
