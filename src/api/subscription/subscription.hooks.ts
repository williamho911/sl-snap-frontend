import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { subscriptionService } from '@/api/subscription/subscription.service.ts'
import {
  TSubscriptionPlan,
  TSubscriptionPlanFormSchema,
} from '@/api/subscription/subscription.types.ts'

export const GET_PLANS_QUERY_KEY = 'plans'
export const GET_PAGINATED_PLANS_QUERY_KEY = 'paginated-plans'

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
