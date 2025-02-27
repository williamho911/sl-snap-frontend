import {useNavbar} from "@/components/layout/context/navbar-context.tsx";
import {TenantCreateDialog} from "@/components/layout/tenant-create-dialog.tsx";

export function NavbarDialogs() {
    const { open, setOpen } = useNavbar();

    return (
        <>
            <TenantCreateDialog key='add-tenant'
                                open={open === 'add_tenant'}
                                onOpenChange={() => setOpen('add_tenant')}
                                />
        </>
    )
}
