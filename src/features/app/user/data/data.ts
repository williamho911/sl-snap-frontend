import {
  IconShield,
  IconUser,
  IconUsersGroup,
  IconUserShield,
} from '@tabler/icons-react'
import { UserStatus } from './schema'

export const callTypes = new Map<UserStatus, string>([
  ['active', 'bg-teal-100/30 text-teal-900 dark:text-teal-200 border-teal-200'],
  ['inactive', 'bg-neutral-300/40 border-neutral-300'],
  ['invited', 'bg-sky-200/40 text-sky-900 dark:text-sky-100 border-sky-300'],
  [
    'suspended',
    'bg-destructive/10 dark:bg-destructive/50 text-destructive dark:text-primary border-destructive/10',
  ],
])

export const subscriptionStatusTypes = new Map<string, string>([
  ['Active', 'bg-sky-100/30 text-sky-900 dark:text-sky-200 border-sky-200'],
  ['Expired', 'bg-red-300/40 border-red-300'],
  ['Expiring Soon', 'bg-yellow-300/40 border-yellow-300'],
])

export const documentStatusTypes = new Map<string, string>([
  ['pending', 'bg-sky-100/30 text-sky-900 dark:text-sky-200 border-sky-200'],
  ['completed', 'bg-green-100/30 text-green-900 dark:text-green-200 border-green-200'],
  ['processing', 'bg-yellow-300/40 border-yellow-300'],
])

export const userTypes = [
  {
    label: 'Super Admin',
    value: 'superuser',
    icon: IconShield,
  },
  {
    label: 'User Admin',
    value: 'admin',
    icon: IconUserShield,
  },
  {
    label: 'User Admin',
    value: 'user_admin',
    icon: IconUsersGroup,
  },
  {
    label: 'User',
    value: 'user',
    icon: IconUser,
  },
] as const
