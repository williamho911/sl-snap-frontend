import { createLazyFileRoute } from '@tanstack/react-router'
import TenantSettings from '@/features/tenant-setting'

export const Route = createLazyFileRoute('/_authenticated/tenant-settings')({
  component: TenantSettings,
})
