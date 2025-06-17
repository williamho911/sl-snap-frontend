import { useCallback } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useStore } from '@/store/store.ts'
import { useLogoutMutation } from '@/api/auth'

export const useAppLayout = () => {
  const router = useRouter()
  const navigate = useNavigate()

  const { resetAuthStore, user } = useStore()

  const { mutateAsync } = useLogoutMutation(user, {
    onError: () => {
      // Handle logout error silently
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
        // Handle redirect error silently
      })
  }, [resetAuthStore, mutateAsync, navigate, router])

  return {
    handleLogout,
  }
}
