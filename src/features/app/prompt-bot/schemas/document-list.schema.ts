import { z } from 'zod'

export const documentListSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  key: z.string(),
  mime: z.string(),
  fileType: z.string().optional(),
  documentFieldId: z.string(),
  status: z.string().optional(),
  createdAt: z.string().optional(),
  columnMapping: z.record(z.string(), z.string().nullable()).optional(),
})
export type TDocumentListSchema = z.infer<typeof documentListSchema>
