import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { tenantService } from '@/api/tenant/tenant.service.ts'
import { TTenant } from '@/api/tenant/tenant.types.ts'
import { userService } from '@/api/user'
import { TUserInviteMutationOptions } from '@/api/user/user.hook.ts'

export const GET_USER_TENANT_QUERY_KEY = 'user-tenants'
export const GET_TENANT_LIST_QUERY_KEY = 'tenants-list'

export const useGetUserTenantsQuery = () => {
  return useQuery({
    queryKey: [GET_USER_TENANT_QUERY_KEY],
    queryFn: async () => await userService.getUserTenants(),
  })
}

export const useGetTenantsQuery = (
  { pageIndex, pageSize },
  options?: Omit<
    UseQueryOptions<RecursivePartial<TTenant[]>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_TENANT_LIST_QUERY_KEY, { pageIndex, pageSize }],
    queryFn: () => tenantService.getTenants({ pageIndex, pageSize }),
    ...options,
  })
}

export const useTenantDeletionMutation = (
  options?: TUserInviteMutationOptions
) => {
  return useMutation({
    mutationFn: (tenantId: string) => tenantService.deleteTenant(tenantId),
    ...options,
  })
}

export const useStartStopTenantMutation = (
    options?: TUserInviteMutationOptions
) => {
  return useMutation({
    mutationFn: (tenantId: string) => tenantService.startStopTenant(tenantId),
    ...options,
  })
}

export const useGetTenantSubscriptionQuery = (
  options?: Omit<
    UseQueryOptions<RecursivePartial<{ endDate: Date }>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: ['tenant-subscription'],
    queryFn: () => tenantService.getSubscriptionExpiry(),
    ...options,
  })
}

export type TCreateTenantMutationOptions = UseMutationOptions<
  void,
  TApiServiceError
>

export const useCreateTenantMutation = (
  options?: TCreateTenantMutationOptions
) => {
  return useMutation({
    mutationFn: (createTenantDto: {
      name: string
      plan: string
      startDate: Date | string
    }): Promise<boolean> => tenantService.createTenant(createTenantDto),
    ...options,
  })
}
