import * as React from 'react'
import { useStore } from '@/store/store.ts'
import { ChevronsUpDown, Plus } from 'lucide-react'
import { useGetUserTenantsQuery } from '@/api/tenant/tenant.hooks'
import { TTenant } from '@/api/tenant/tenant.types.ts'
import { USER_ROLES } from '@/api/user'
import { useUploadManager } from '@/hooks/use-upload-manager'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { useNavbar } from '@/components/layout/context/navbar-context.tsx'
import { TenantSwitchWarningDialog } from './tenant-switch-warning-dialog'

export function TeamSwitcher() {
  const { user, tenant } = useStore.getState()
  const { isMobile } = useSidebar()
  const { setOpen } = useNavbar()
  const [activeTenant, setActiveTenant] = React.useState<TTenant | null>(null)
  const [showWarningDialog, setShowWarningDialog] = React.useState(false)
  const [pendingTenantSwitch, setPendingTenantSwitch] = React.useState<TTenant | null>(null)
  
  // Get upload manager to check for active uploads
  const { hasActiveUploads, activeUploadsCount } = useUploadManager()

  const {
    data: allTenants,
    isSuccess,
    isError,
    isPending,
  } = useGetUserTenantsQuery()

  // Set default tenant when data is fetched
  React.useEffect(() => {
    setActiveTenant(tenant)
  }, [isSuccess, allTenants, tenant])

  const handleTenantChange = (selectedTenant: TTenant) => {
    // Check if there are active uploads before switching
    if (hasActiveUploads) {
      setPendingTenantSwitch(selectedTenant)
      setShowWarningDialog(true)
      return
    }
    
    // Proceed with tenant switch if no active uploads
    performTenantSwitch(selectedTenant)
  }

  const performTenantSwitch = (selectedTenant: TTenant) => {
    setActiveTenant(selectedTenant)
    useStore.setState((prev) => {
      return {
        ...prev,
        tenant: {
          ...selectedTenant,
          isBaseTenant: selectedTenant.slug === 'cmrs',
        },
      }
    })
    location.reload()
  }

  const handleConfirmSwitch = () => {
    if (pendingTenantSwitch) {
      performTenantSwitch(pendingTenantSwitch)
    }
    setShowWarningDialog(false)
    setPendingTenantSwitch(null)
  }

  const handleCancelSwitch = () => {
    setShowWarningDialog(false)
    setPendingTenantSwitch(null)
  }

  if (isPending) return <p>Loading...</p>
  if (isError) return <p>Error..</p>

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size='lg'
                className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
              >
                <div className='grid flex-1 text-left text-sm leading-tight'>
                  <span className='truncate font-semibold'>
                    {activeTenant?.name}
                  </span>
                  {/*<span className='truncate text-xs'>{activeTenant.plan}</span>*/}
                </div>
                <ChevronsUpDown
                  className={
                    ['superuser', 'admin'].includes(user?.role || '') &&
                    allTenants?.length !== 0
                      ? 'ml-auto'
                      : 'hidden'
                  }
                />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className='w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg'
              align='start'
              side={isMobile ? 'bottom' : 'right'}
              sideOffset={4}
              hidden={
                ['user_admin', 'user'].includes(user?.role || '') ||
                allTenants?.length === 0
              }
            >
              <DropdownMenuLabel className='text-xs text-muted-foreground'>
                Tenants
              </DropdownMenuLabel>
              {allTenants?.map((tenant) => (
                <DropdownMenuItem
                  key={tenant.name}
                  onClick={() => handleTenantChange(tenant)}
                  className='gap-2 p-2'
                >
                  {tenant.name}
                </DropdownMenuItem>
              ))}
              {user?.role === USER_ROLES.superuser && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className='gap-2 p-2'
                    onClick={() => setOpen('add_tenant')}
                  >
                    <div className='flex size-6 items-center justify-center rounded-md border bg-background'>
                      <Plus className='size-4' />
                    </div>
                    <div className='font-medium text-muted-foreground'>
                      Add Tenant
                    </div>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      {/* Warning Dialog */}
      <TenantSwitchWarningDialog
        open={showWarningDialog}
        onOpenChange={handleCancelSwitch}
        onConfirm={handleConfirmSwitch}
        activeUploadsCount={activeUploadsCount}
        targetTenantName={pendingTenantSwitch?.name || ''}
      />
    </>
  )
}
