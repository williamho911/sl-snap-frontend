import { z } from 'zod'

export const tenantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
})

export type TTenant = z.infer<typeof tenantSchema>
export type TGetAllTenantPayload = TTenant
