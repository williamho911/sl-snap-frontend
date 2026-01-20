import { TenantsDeleteDialog } from '@/features/app/tenant/components/tenants-delete-dialog.tsx'
import { TenantsRenewDialog } from '@/features/app/tenant/components/tenants-renew-dialog.tsx'
import { TenantCreateDialog } from '@/components/layout/tenant-create-dialog.tsx'
import { useTenants } from '@/features/app/tenant/context/tenants-context.tsx'

export function TenantsDialogs() {
  const { open, setOpen, currentRow, setCurrentRow } = useTenants()
  return (
    <>
      <TenantCreateDialog
        key='tenant-add'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />
      {currentRow && (
        <>
          <TenantsDeleteDialog
            key={`tenant-delete-${currentRow.id}`}
            open={open === 'delete'}
            onOpenChange={() => {
              setOpen('delete')
              setTimeout(() => {
                setCurrentRow(null)
              }, 500)
            }}
            currentRow={currentRow}
          />
          <TenantsRenewDialog
            key={`tenant-renew-subscription-${currentRow.id}`}
            open={open === 'renew'}
            onOpenChange={() => {
              setOpen('renew')
              setTimeout(() => {
                setCurrentRow(null)
              }, 500)
            }}
            currentRow={currentRow}
          />
        </>
      )}
    </>
  )
}
