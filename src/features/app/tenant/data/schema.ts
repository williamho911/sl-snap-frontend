import { z } from 'zod'

const minDate = new Date()
minDate.setHours(0, 0, 0, 0)

export type Tenant = {
  id: string
  name: string
}

export type TenantListItem = {
  id: string
  name: string
  slug: string
  plan: {
    id: string
    name: string
    duration: number
  }
  subscriptionStartDate: Date
  subscriptionEndDate: Date
  status: string
  isActive: boolean
}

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
