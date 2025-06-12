import { z } from 'zod'

const documentListSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  key: z.string(),
  mime: z.string(),
  documentFieldId: z.string(),
})
export type TDocumentListSchema = z.infer<typeof documentListSchema>
