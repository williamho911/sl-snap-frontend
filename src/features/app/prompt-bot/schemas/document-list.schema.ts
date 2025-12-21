import { z } from 'zod'

export const documentListSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  key: z.string(),
  mime: z.string(),
  fileType: z.string().optional(),
  documentFieldId: z.string(),
})
export type TDocumentListSchema = z.infer<typeof documentListSchema>
