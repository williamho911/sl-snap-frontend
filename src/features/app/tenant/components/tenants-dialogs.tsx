import {useTenants} from "@/features/app/tenant/context/tenants-context.tsx";
import {TenantsDeleteDialog} from "@/features/app/tenant/components/tenants-delete-dialog.tsx";

export function TenantsDialogs() {
    const { open, setOpen, currentRow, setCurrentRow } = useTenants()
    return (
        <>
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
                </>
            )}
        </>
    )
}
