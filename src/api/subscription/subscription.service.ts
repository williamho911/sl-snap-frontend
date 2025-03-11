import { ApiService, TApiServiceOptions } from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import {
  TGetAllSubscriptionPlanResponse,
  TSubscriptionPlan,
  TSubscriptionPlanFormSchema,
} from '@/api/subscription/subscription.types.ts'

const apiService = new ApiService()
apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class SubscriptionService {
  rootEndpoint = `subscriptions` as const

  getPlans(options?: TApiServiceOptions) {
    return apiService.get<TGetAllSubscriptionPlanResponse[]>(
      `${this.rootEndpoint}/plans`,
      options
    )
  }

  getPaginatedPlans(
    pagination: { pageIndex: number; pageSize: number },
    options?: TApiServiceOptions
  ) {
    const { pageIndex, pageSize } = pagination
    return apiService.get<TSubscriptionPlan[]>(
      `${this.rootEndpoint}/paginated-plans?page=${pageIndex + 1}&perPage=${pageSize}`,
      options
    )
  }

  createSubscriptionPlan(
    payload: TSubscriptionPlanFormSchema,
    options?: TApiServiceOptions
  ) {
    return apiService.post<boolean>(`${this.rootEndpoint}/`, payload, options)
  }
}

export const subscriptionService = new SubscriptionService()
