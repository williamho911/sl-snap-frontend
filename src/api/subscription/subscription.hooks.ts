import {useQuery} from "@tanstack/react-query";
import {subscriptionService} from "@/api/subscription/subscription.service.ts";

export const GET_PLANS_QUERY_KEY = 'plans'

export const useGetPlansQuery = () => {
    return useQuery({
        queryKey: [GET_PLANS_QUERY_KEY],
        queryFn: async () => await subscriptionService.getPlans(),
    })
}
