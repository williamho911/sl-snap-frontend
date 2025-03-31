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
})
export type TSubscriptionHistoryList = z.infer<
  typeof subscriptionHistoryListSchema
>
