import { useMutation, UseMutationOptions } from '@tanstack/react-query'
import { TApiServiceError } from '../apiService'
import { authService } from './auth.service'

export type TUseLogoutMutationOptions = UseMutationOptions<
  void,
  TApiServiceError
>

export const useLogoutMutation = (
  user: any,
  options?: TUseLogoutMutationOptions
) => {
  return useMutation({
    mutationFn: () => authService.logout(user.id),
    ...options,
  })
}
