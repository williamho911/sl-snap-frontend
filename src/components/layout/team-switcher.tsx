import * as React from 'react'
import { useStore } from '@/store/store.ts'
import { ChevronsUpDown, Plus } from 'lucide-react'
import { useGetUserTenantsQuery } from '@/api/tenant/tenant.hooks'
import { TTenant } from '@/api/tenant/tenant.types.ts'
import { USER_ROLES } from '@/api/user'
import { useUploadManager } from '@/hooks/use-upload-manager'
import { buildSubdomainUrl } from '@/utils/subdomain'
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
  const { isMobile, state } = useSidebar()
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
    // Get current auth tokens from store to pass to new subdomain
    const { accessToken, refreshToken, expiresAt, user } = useStore.getState()

    // Build the new tenant's subdomain URL
    const newUrl = buildSubdomainUrl(selectedTenant.slug, window.location.pathname)

    // If we have auth tokens, pass them via URL hash so the new subdomain can restore the session
    // Using hash instead of query params to avoid tokens being logged in server logs
    if (accessToken && refreshToken && user) {
      const authData = {
        accessToken,
        refreshToken,
        expiresAt,
        user,
      }
      const encodedAuth = encodeURIComponent(btoa(JSON.stringify(authData)))
      window.location.href = `${newUrl}#auth=${encodedAuth}`
    } else {
      window.location.href = newUrl
    }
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
                {state === 'collapsed' ? (
                  // Collapsed state - show avatar with first two letters
                  <div className='flex items-center justify-center w-8 h-8 rounded-md bg-primary/10 text-primary font-semibold text-sm'>
                    {activeTenant?.name?.slice(0, 2).toUpperCase() || 'T'}
                  </div>
                ) : (
                  // Expanded state - show full name
                  <>
                    <div className='flex items-center gap-2 flex-1'>
                      <div className='flex items-center justify-center w-8 h-8 rounded-md bg-primary/10 text-primary font-semibold text-sm'>
                        {activeTenant?.name?.slice(0, 2).toUpperCase() || 'T'}
                      </div>
                      <div className='grid flex-1 text-left text-sm leading-tight'>
                        <span className='truncate font-semibold'>
                          {activeTenant?.name}
                        </span>
                        {/*<span className='truncate text-xs'>{activeTenant.plan}</span>*/}
                      </div>
                    </div>
                    <ChevronsUpDown
                      className={
                        ['superuser', 'admin'].includes(user?.role || '') &&
                        allTenants?.length !== 0
                          ? 'ml-auto'
                          : 'hidden'
                      }
                    />
                  </>
                )}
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
                      Add Client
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
