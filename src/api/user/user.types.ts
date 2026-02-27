import { z } from 'zod'

export const USER_ROLES = {
  superuser: 'superuser',
  admin: 'admin',
  user_admin: 'user_admin',
  user: 'user',
} as const

export const userRoleSchema = z.nativeEnum(USER_ROLES)

export const userSchema = z.object({
  id: z.string().min(1),
  username: z.string().min(1),
  role: z.string(),

  email: z.string().email(),
  name: z.string().min(1),

  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const userTokenSchema = z.object({
  refreshToken: z.string().min(1),
  accessToken: z.string().min(1),
  expiresAt: z.number(),
})

export const userInviteSchema = z.object({
  email: z.string().email(),
  role: z.string(),
  tenants: z.string().array(),
})

export const userDeleteSchema = z.object({
  id: z.string().min(1),
})

export type TUserToken = z.infer<typeof userTokenSchema>

export type TUser = z.infer<typeof userSchema>
export type TUserInvite = z.infer<typeof userInviteSchema>

export type TUpdateUserRequestPayload = RecursivePartial<TUser>
export type TCurrentUserResponsePayload = RecursivePartial<TUser>

export type TUserInviteRequestPayload = RecursivePartial<TUserInvite>
export type TDeleteUserRequestPayload = z.infer<typeof userDeleteSchema>

export type TUpdateUserResponsePayload = TUser
