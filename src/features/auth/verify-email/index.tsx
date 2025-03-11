import { useNavigate } from '@tanstack/react-router'
import { Route } from '@/routes/(auth)/verify-email.tsx'

export default function VerifyEmail() {
  const navigate = useNavigate()
  const { data }: { data: { email: string } } = Route.useLoaderData()
  if (data) {
    navigate({ to: `/sign-in?email=${data.email}` })
  }

  return (
    <>
      <p>Verifying email...</p>
    </>
  )
}
