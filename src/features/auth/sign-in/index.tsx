import { Route } from '@/routes/(auth)/sign-in.tsx'
import { Card } from '@/components/ui/card'
import AuthLayout from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'

export default function SignIn() {
  const email = Route.useLoaderData()
  console.log('Current environment:', import.meta.env.MODE)
  const formData = {
    email: email || '',
  }

  return (
    <AuthLayout>
      <Card className='p-6'>
        <div className='flex flex-col space-y-2 text-left mb-4'>
          <h1 className='text-2xl font-semibold tracking-tight text-primary-800'>
            Login
          </h1>
          <p className='text-sm text-muted-foreground'>
            Enter your email below to log into your account
          </p>
        </div>
        <UserAuthForm data={formData} />
      </Card>
    </AuthLayout>
  )
}
