import {z} from "zod";

export const subscriptionPlanSchema = z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    slug: z.string().min(1),
})

export type TSubscriptionPlan = z.infer<typeof subscriptionPlanSchema>
export type TGetAllSubscriptionPlanResponse = TSubscriptionPlan
