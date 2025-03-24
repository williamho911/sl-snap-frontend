import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TAuthStoreState } from '@/store'
import { TApiServiceError } from '@/api/apiService.ts'
import { authService, TUseLogoutMutationOptions } from '@/api/auth'
import { userService } from '@/api/user/user.service.ts'
import {
  TUpdateUserRequestPayload,
  TUser,
  TUserInviteRequestPayload,
} from '@/api/user/user.types.ts'

export const GET_CURRENT_USER_QUERY_KEY = 'user/me'
export const GET_USER_LIST_QUERY_KEY = 'user'

export const useGetCurrentUserQuery = (
  options?: Omit<
    UseQueryOptions<RecursivePartial<TAuthStoreState>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CURRENT_USER_QUERY_KEY],
    queryFn: async () => await userService.getCurrentUserDetail(),
    ...options,
  })
}

export const useGetUsersQuery = (
  options?: Omit<
    UseQueryOptions<RecursivePartial<TUser[]>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_USER_LIST_QUERY_KEY],
    queryFn: async () => await userService.getUsers(),
    ...options,
  })
}

export type TUserInviteMutationOptions = UseMutationOptions<
  void,
  TApiServiceError
>

export type TUserUpdateMutationOptions = UseMutationOptions<
  void,
  TApiServiceError
>

export const useUserInviteMutation = (
  userInvite: any,
  options?: TUserInviteMutationOptions
) => {
  return useMutation({
    mutationFn: async (userIn: any) => await userService.userInvite(userIn),
    ...options,
  })
}

export const useUserDeleteMutation = (options?: TUserInviteMutationOptions) => {
  return useMutation({
    mutationFn: async (deleteUserId: string) =>
      await userService.deleteUser({ id: deleteUserId }),
    ...options,
  })
}

export const useUserUpdateMutation = (options?: TUserUpdateMutationOptions) => {
  return useMutation({
    mutationFn: async (payload: TUpdateUserRequestPayload) =>
      await userService.updateUser(payload),
    ...options,
  })
}
