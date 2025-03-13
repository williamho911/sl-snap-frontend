import { createFileRoute } from '@tanstack/react-router'
import SignIn from '@/features/auth/sign-in'

export const Route = createFileRoute('/(auth)/sign-in')({
  loader: ({ location }) => {
    const searchParams = new URLSearchParams(location.search)
    const email = searchParams.get('email')
    console.log('loader #1', email)
    if (email) {
      return email
    }
  },
  component: SignIn,
})
