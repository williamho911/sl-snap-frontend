import { z } from 'zod'

const documentListSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  key: z.string(),
  mime: z.string(),
  classificationSchemaId: z.string().optional(),
  classificationSchema: z.object({
    id: z.string(),
    abbreviation: z.string(),
    name: z.string(),
    definition: z.string(),
    examples: z.string().optional(),
  }).optional(),
})
export type TDocumentListSchema = z.infer<typeof documentListSchema>
