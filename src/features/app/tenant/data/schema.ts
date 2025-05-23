import { z } from 'zod'

const minDate = new Date()
minDate.setHours(0, 0, 0, 0)

const tenantSchema = z.object({
  id: z.string(),
  name: z.string(),
})
export type Tenant = z.infer<typeof tenantSchema>

const tenantListItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  plan: z.object({
    id: z.string().uuid(),
    name: z.string(),
    duration: z.number(),
  }),
  subscriptionStartDate: z.date(),
  subscriptionEndDate: z.date(),
  status: z.string(),
  isActive: z.boolean(),
})
export type TenantListItem = z.infer<typeof tenantListItemSchema>

export const tenantRenewSubscriptionSchema = z.object({
  startDate: z
    .date({
      required_error: 'Start date is required',
      invalid_type_error: 'Start date must be a valid date',
    })
    .min(minDate, { message: 'Start date cannot be earlier than today' }),
  plan: z.string().min(1, 'Plan is required'),
  discount: z.coerce
    .number()
    .min(0)
    .max(100, 'Discount cannot be more than 100%'),
  notes: z.string(),
  tenantId: z.string(),
})
export type TenantRenewSubscriptionForm = z.infer<
  typeof tenantRenewSubscriptionSchema
>
