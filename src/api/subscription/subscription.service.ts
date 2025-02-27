import {ApiService, TApiServiceOptions} from "@/api/apiService.ts";
import {withAuthHooks} from "@/api/auth";
import {TGetAllSubscriptionPlanResponse} from "@/api/subscription/subscription.types.ts";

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
}

export const subscriptionService = new SubscriptionService();
