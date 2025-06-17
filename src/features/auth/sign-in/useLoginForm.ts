import { useCallback, FormEvent } from 'react'
import { DefaultValues, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useStore } from '@/store/store'
import { authLoginRequestSchema, TAuthLoginRequestPayload } from '@/api/auth'
import { authService } from '@/api/auth'

export type TUseLoginFormProps = {
  defaultValues?: DefaultValues<TAuthLoginRequestPayload>
}

export const useLoginForm = ({ defaultValues }: TUseLoginFormProps = {}) => {
  const form = useForm<TAuthLoginRequestPayload>({
    resolver: zodResolver(authLoginRequestSchema),
    defaultValues,
  })

  const router = useRouter()
  const navigate = useNavigate()

  const { updateAuthStore } = useStore.getState()
  const handleSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      form
        .handleSubmit(async (payload) => {
          const { data, error } = await authService.login(payload)

          if (data) {
            useStore.setState((prev) => {
              return {
                ...prev,
                tenant: data.tenant,
              }
            })

            await router
              .invalidate()
              .finally(() => {
                // navigate to the app
                navigate({ to: `/verify-otp`, search: { ref: data.ref } })
              })
              .catch(() => {
                // Handle error silently
              })
          }

          if (error) {
            const { message, code } = await error.response.json()
            if (code === 'ERROR_USER_EMAIL_DOES_NOT_EXIST') {
              form.setError('email', { message })
            } else if (code === 'TENANT_DOES_NOT_EXIST') {
              form.setError('email', { message })
            } else if (code === 'TENANT_SERVICE_STOPPED') {
              form.setError('email', { message })
            }
          }
        })(e)
        .catch(() => {
          // Handle error silently
        })
    },
    [form, router, navigate]
  )

  return {
    form,
    handleSubmit,
  }
}
