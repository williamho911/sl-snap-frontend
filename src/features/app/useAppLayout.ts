import { useCallback } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useStore } from '@/store/store.ts'
import { useLogoutMutation } from '@/api/auth'

export const useAppLayout = () => {
  const router = useRouter()
  const navigate = useNavigate()

  const { resetAuthStore, user } = useStore()

  const { mutateAsync } = useLogoutMutation(user, {
    onError: (error) => {
      console.log('Failed to logout user.')
    },
  })

  const handleLogout = useCallback(async () => {
    await mutateAsync()
    router
      .invalidate()
      .finally(() => {
        navigate({ to: '/sign-in' }).then(() => {
          resetAuthStore()
        })
      })
      .catch(() => {
        console.log('Redirect Error')
      })
  }, [resetAuthStore])

  return {
    handleLogout,
  }
}
