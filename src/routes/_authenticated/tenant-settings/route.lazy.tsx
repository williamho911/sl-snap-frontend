import TenantSettings from '@/features/tenant-setting'
import { createLazyFileRoute } from '@tanstack/react-router'

export const Route = createLazyFileRoute('/_authenticated/tenant-settings')({
  component: TenantSettings,
})
