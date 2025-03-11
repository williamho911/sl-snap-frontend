import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { externalService } from '@/api/external/external.service.ts'
import VerifyEmail from '@/features/auth/verify-email'

export const Route = createFileRoute('/(auth)/verify-email')({
  validateSearch: (search) => {
    return {
      token: search.token ? String(search.token) : undefined,
    }
  },
  loader: async ({ location }) => {
    const searchParams = new URLSearchParams(location.search)
    const token = searchParams.get('token')
    if (token) {
      const { error, data } = await externalService.verifyEmail({ token })
      return {
        error,
        data,
      }
    }
  },
  component: VerifyEmail,
})
