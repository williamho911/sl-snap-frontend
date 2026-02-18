import { z } from 'zod'

const documentListSchema = z.object({
  id: z.string(),
  documentFieldValue: z.string(),
})

export type TDocumentFieldValueListSchema = z.infer<typeof documentListSchema>
