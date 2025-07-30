import { z } from 'zod'

export const classificationSchemaListSchema = z.object({
  id: z.string(),
  abbreviation: z.string(),
  name: z.string(),
  definition: z.string(),
  examples: z.string().optional(),
  status: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  // Tree structure fields
  parentId: z.string().nullable().optional(),
  level: z.number(),
  sortOrder: z.number(),
  path: z.string().nullable().optional(),
  // Computed fields for tree display
  hasChildren: z.boolean().optional(),
  childrenCount: z.number().optional(),
})

// Recursive type for tree representation
export type TClassificationSchemaTreeNode = z.infer<typeof classificationSchemaListSchema> & {
  children?: TClassificationSchemaTreeNode[]
}

export const classificationSchemaTreeSchema = z.object({
  roots: z.array(classificationSchemaListSchema),
  totalNodes: z.number(),
  maxDepth: z.number(),
})

export type TClassificationSchemaListSchema = z.infer<typeof classificationSchemaListSchema>
export type TClassificationSchemaTreeSchema = z.infer<typeof classificationSchemaTreeSchema>