import { ApiService, TApiServiceOptions } from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import {
  TAdjustSubscriptionFormSchema,
  TGetAllSubscriptionPlanResponse,
  TSubscriptionPlan,
  TSubscriptionPlanFormSchema,
} from '@/api/subscription/subscription.types.ts'
import { TenantRenewSubscriptionForm } from '@/features/app/tenant/data/schema.ts'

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

  getPaginatedSubscriptionHistory(
    tenantId: string,
    pagination: { pageIndex: number; pageSize: number },
    options?: TApiServiceOptions
  ) {
    const { pageIndex, pageSize } = pagination
    return apiService.get<{ items: TSubscriptionPlan[]; count: number }>(
      `${this.rootEndpoint}/${tenantId}/history?page=${pageIndex + 1}&perPage=${pageSize}`,
      options
    )
  }

  createSubscriptionPlan(
    payload: TSubscriptionPlanFormSchema,
    options?: TApiServiceOptions
  ) {
    return apiService.post<boolean>(`${this.rootEndpoint}/`, payload, options)
  }

  updateSubscriptionPlan(
    id: string,
    payload: TSubscriptionPlanFormSchema,
    options?: TApiServiceOptions
  ) {
    return apiService.patch<boolean>(
      `${this.rootEndpoint}/${id}`,
      payload,
      options
    )
  }

  adjustSubscription(
    id: string,
    payload: TAdjustSubscriptionFormSchema,
    options?: TApiServiceOptions
  ) {
    return apiService.patch<boolean>(
      `${this.rootEndpoint}/adjust/${id}`,
      payload,
      options
    )
  }

  renewSubscription(
    payload: TenantRenewSubscriptionForm,
    options?: TApiServiceOptions
  ) {
    return apiService.post<void>(`${this.rootEndpoint}/renew`, payload, options)
  }
}

export const subscriptionService = new SubscriptionService()
