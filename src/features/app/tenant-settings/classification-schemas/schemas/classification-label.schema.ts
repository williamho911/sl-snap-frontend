import { z } from 'zod'

export const classificationLabelSchema = z.object({
  id: z.string(),
  name: z.string(),
  definition: z.string(),
  keywords: z.string(),
  keywordsList: z.array(z.string()),
  status: z.boolean(),
  classificationSchemaId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const classificationLabelCreateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  definition: z.string().min(1, 'Definition is required'),
  keywords: z.string().optional(),
  status: z.boolean().optional(),
})

export const classificationLabelEditSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  definition: z.string().min(1, 'Definition is required'),
  keywords: z.string().optional(),
  status: z.boolean().optional(),
})

export type TClassificationLabel = z.infer<typeof classificationLabelSchema>
export type TClassificationLabelCreate = z.infer<typeof classificationLabelCreateSchema>
export type TClassificationLabelEdit = z.infer<typeof classificationLabelEditSchema>