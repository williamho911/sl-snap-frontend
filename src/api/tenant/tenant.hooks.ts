import {useMutation, UseMutationOptions, useQuery, UseQueryOptions} from '@tanstack/react-query'
import {TUser, userService} from "@/api/user";
import {TApiServiceError} from "@/api/apiService.ts";
import {tenantService} from "@/api/tenant/tenant.service.ts";
import {GET_USER_LIST_QUERY_KEY} from "@/api/user/user.hook.ts";
import {TGetAllTenantPayload, TTenant} from "@/api/tenant/tenant.types.ts";

export const GET_USER_TENANT_QUERY_KEY = 'user-tenants'
export const GET_TENANT_LIST_QUERY_KEY = 'tenants-list'

export const useGetUserTenantsQuery = () => {
  return useQuery({
    queryKey: [GET_USER_TENANT_QUERY_KEY],
    queryFn: async () => await userService.getUserTenants(),
  })
}

export const useGetTenantsQuery = (
   { page, pageSize },
    options?: Omit<
        UseQueryOptions<RecursivePartial<TTenant[]>, TApiServiceError>,
        'queryKey' | 'queryFn'
    >
) => {
  return useQuery({
    queryKey: [GET_TENANT_LIST_QUERY_KEY],
    queryFn: () => tenantService.getTenants({ page, pageSize }),
    ...options,
  })
}

// export const useGetTenants = ({  pagination }) => {
//   const {
//     data: allUsersData,
//     isLoading: isAllUsersDataLoading,
//   } = useQuery<TGetAllTenantPayload>({
//     queryKey: ["tenants", pagination],
//     queryFn: () => tenantService.getTenants(pagination)
//   });
//
//   return { allUsersData, isAllUsersDataLoading };
// }

export type TCreateTenantMutationOptions = UseMutationOptions<
    void,
    TApiServiceError
>

export const useCreateTenantMutation = (
    options?: TCreateTenantMutationOptions
) => {
  return useMutation({
    mutationFn: (createTenantDto: { name: string, plan: string, startDate: Date | string}): Promise<boolean> => tenantService.createTenant(createTenantDto),
    ...options,
  })
}
