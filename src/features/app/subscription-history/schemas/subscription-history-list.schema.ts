import { z } from 'zod'

const subscriptionHistoryListSchema = z.object({
  id: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
  originalPrice: z.number(),
  discountPercentage: z.number(),
  finalPrice: z.number(),
  startDate: z.date(),
  endDate: z.string(),
  notes: z.string(),
  amaQuota: z.number().optional(),
  creditQuota: z.number().optional(),
  outputCost: z.number().optional(),
  inputCost: z.number().optional(),
  totalInputTokens: z.number().nullable().optional(),
  totalOutputTokens: z.number().nullable().optional(),
  classifierInputTokens: z.number().nullable().optional(),
  classifierOutputTokens: z.number().nullable().optional(),
  subscriptionPlan: z
    .object({
      id: z.string(),
      name: z.string(),
      amaQuota: z.number().optional(),
      creditQuota: z.number().optional(),
    })
    .optional(),
})
export type TSubscriptionHistoryList = z.infer<
  typeof subscriptionHistoryListSchema
>
