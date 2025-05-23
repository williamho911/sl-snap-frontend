import { z } from 'zod'

const customFieldListSchema = z.object({
    name: z.string(),
    createdAt: z.date(),
})

export type TCustomFieldListSchema = z.infer<typeof customFieldListSchema>
