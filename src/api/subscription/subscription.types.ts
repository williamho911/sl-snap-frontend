import { z } from 'zod'

export const subscriptionPlanSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1).optional(),
  duration: z.number(),
  maxUsers: z.number(),
  maxAdmins: z.number().optional(),
  price: z.number().optional(),
  amaQuota: z.number().optional(),
  creditQuota: z.number().optional(),
  outputCost: z.number().optional(),
  inputCost: z.number().optional(),
})

export const subscriptionPlanFormSchema = z.object({
  name: z.string().max(160).min(4),
  duration: z.coerce.number({ required_error: 'Duration is required' }),
  maxUsers: z.coerce.number().min(1).max(20),
  maxUserAdmins: z.coerce.number().min(1).max(20),
  price: z.coerce.number().min(1),
  amaQuota: z.coerce.number().min(0).optional(),
  creditQuota: z.coerce.number().min(0).optional(),
  outputCost: z.coerce.number().min(0).optional(),
  inputCost: z.coerce.number().min(0).optional(),
  modules: z.array(z.string()).optional(),
})

export type TSubscriptionPlanFormSchema = z.infer<
  typeof subscriptionPlanFormSchema
>

export const adjustSubscriptionFormSchema = z.object({
  amaQuota: z.coerce.number().min(0),
  creditQuota: z.coerce.number().min(0),
  outputCost: z.coerce.number().min(0),
  inputCost: z.coerce.number().min(0),
})

export type TAdjustSubscriptionFormSchema = z.infer<
  typeof adjustSubscriptionFormSchema
>
export type TSubscriptionPlan = z.infer<typeof subscriptionPlanSchema>
export type TGetAllSubscriptionPlanResponse = TSubscriptionPlan
