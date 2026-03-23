import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { subscriptionService } from '@/api/subscription/subscription.service.ts'
import {
  TAdjustSubscriptionFormSchema,
  TSubscriptionPlan,
  TSubscriptionPlanFormSchema,
} from '@/api/subscription/subscription.types.ts'
import { TSubscriptionHistoryList } from '@/features/app/subscription-history/schemas/subscription-history-list.schema.ts'
import { TenantRenewSubscriptionForm } from '@/features/app/tenant/data/schema.ts'

export const GET_PLANS_QUERY_KEY = 'plans'
export const GET_PAGINATED_PLANS_QUERY_KEY = 'paginated-plans'
export const GET_PAGINATED_SUBSCRIPTION_QUERY_KEY =
  'paginated-subscription-history'

export const useGetPlansQuery = () => {
  return useQuery({
    queryKey: [GET_PLANS_QUERY_KEY],
    queryFn: async () => await subscriptionService.getPlans(),
  })
}

export const useGetPaginatedPlansQuery = (
  { pageIndex, pageSize },
  options?: Omit<
    UseQueryOptions<RecursivePartial<TSubscriptionPlan[]>, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_PAGINATED_PLANS_QUERY_KEY, { pageIndex, pageSize }],
    queryFn: () =>
      subscriptionService.getPaginatedPlans({ pageIndex, pageSize }),
    ...options,
  })
}

export type TCreateSubscriptionPlanMutationOptions = UseMutationOptions<
  void,
  TApiServiceError
>

export const useCreateSubscriptionPlanMutation = (
  options?: TCreateSubscriptionPlanMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TSubscriptionPlanFormSchema) =>
      await subscriptionService.createSubscriptionPlan(payload),
    ...options,
  })
}

export const useUpdateSubscriptionPlanMutation = (
  options?: TCreateSubscriptionPlanMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TSubscriptionPlanFormSchema & { id: string }) => {
      const { id, ...data } = payload
      return await subscriptionService.updateSubscriptionPlan(id, data)
    },
    ...options,
  })
}

export const useAdjustSubscriptionMutation = (
  options?: TCreateSubscriptionPlanMutationOptions
) => {
  return useMutation({
    mutationFn: async (
      payload: TAdjustSubscriptionFormSchema & { id: string }
    ) => {
      const { id, ...data } = payload
      return await subscriptionService.adjustSubscription(id, data)
    },
    ...options,
  })
}

export const useRenewSubscriptionMutation = (
  options?: TCreateSubscriptionPlanMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: TenantRenewSubscriptionForm) =>
      await subscriptionService.renewSubscription(payload),
    ...options,
  })
}

export const useSubscriptionHistoryQuery = (
  tenantId: string,
  { pageIndex, pageSize },
  options?: Omit<
    UseQueryOptions<
      { items: TSubscriptionHistoryList[]; count: number },
      TApiServiceError
    >,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [
      GET_PAGINATED_SUBSCRIPTION_QUERY_KEY,
      { pageIndex, pageSize },
      tenantId,
    ],
    queryFn: () =>
      subscriptionService.getPaginatedSubscriptionHistory(tenantId, {
        pageIndex,
        pageSize,
      }),
    ...options,
  })
}
