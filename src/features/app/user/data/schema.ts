import { z } from 'zod'

export const userStatusSchema = z.union([
  z.literal('active'),
  z.literal('inactive'),
  z.literal('invited'),
  z.literal('suspended'),
])
export type UserStatus = z.infer<typeof userStatusSchema>

const userRoleSchema = z.union([
  z.literal('superuser'),
  z.literal('admin'),
  z.literal('user_admin'),
  z.literal('user'),
])

const userSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  username: z.string(),
  email: z.string(),
  phoneNumber: z.string(),
  isActive: z.boolean(),
  isEmailConfirmed: z.boolean(),
  isInternal: z.boolean().optional(),
  role: userRoleSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  userTenants: z.object({}),
})
export type User = z.infer<typeof userSchema>

export const userListSchema = z.array(userSchema)
