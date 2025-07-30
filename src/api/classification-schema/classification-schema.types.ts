import { z } from 'zod'

export const classificationSchemaCreateSchema = z.object({
  abbreviation: z.string(),
  name: z.string(),
  definition: z.string(),
  examples: z.string().optional(),
  status: z.boolean().optional(),
  parentId: z.string().optional(),
  level: z.number().optional(),
  sortOrder: z.number().optional(),
})

export type TClassificationSchemaCreate = z.infer<typeof classificationSchemaCreateSchema>
export type TClassificationSchemaCreateRequestPayload = RecursivePartial<TClassificationSchemaCreate>

export const classificationSchemaUpdateSchema = z.object({
  id: z.string().uuid(),
  abbreviation: z.string().optional(),
  name: z.string().optional(),
  definition: z.string().optional(),
  examples: z.string().optional(),
  status: z.boolean().optional(),
  parentId: z.string().optional(),
  level: z.number().optional(),
  sortOrder: z.number().optional(),
})

export type TClassificationSchemaUpdate = z.infer<typeof classificationSchemaUpdateSchema>
export type TClassificationSchemaUpdateRequestPayload = RecursivePartial<TClassificationSchemaUpdate>

export const classificationSchemaDeleteSchema = z.object({
  id: z.string().uuid(),
})

export type TClassificationSchemaDelete = z.infer<typeof classificationSchemaDeleteSchema>
export type TClassificationSchemaDeleteRequestPayload = RecursivePartial<TClassificationSchemaDelete>

// Tree-specific types
export const classificationSchemaCreateChildSchema = z.object({
  parentId: z.string().uuid(),
  abbreviation: z.string(),
  name: z.string(),
  definition: z.string(),
  examples: z.string().optional(),
  status: z.boolean().optional(),
  sortOrder: z.number().optional(),
})

export type TClassificationSchemaCreateChild = z.infer<typeof classificationSchemaCreateChildSchema>
export type TClassificationSchemaCreateChildRequestPayload = RecursivePartial<TClassificationSchemaCreateChild>

export const classificationSchemaMoveNodeSchema = z.object({
  nodeId: z.string().uuid(),
  newParentId: z.string().uuid().optional(),
  newSortOrder: z.number().optional(),
})

export type TClassificationSchemaMoveNode = z.infer<typeof classificationSchemaMoveNodeSchema>
export type TClassificationSchemaMoveNodeRequestPayload = RecursivePartial<TClassificationSchemaMoveNode>