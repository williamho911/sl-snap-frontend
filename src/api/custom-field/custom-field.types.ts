import { z } from 'zod'

export const customFieldEditSchema = z.object({
  name: z.string(),
})

export type TCustomFieldEdit = z.infer<typeof customFieldEditSchema>
export type TCustomFieldEditRequestPayload = RecursivePartial<TCustomFieldEdit>

export const customFieldUpdateSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string(),
  identifier: z.string(),
})
export type TCustomFieldUpdate = z.infer<typeof customFieldUpdateSchema>
export type TCustomFieldUpdateRequestPayload =
  RecursivePartial<TCustomFieldUpdate>
