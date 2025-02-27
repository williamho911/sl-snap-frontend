import React from "react";
import useDialogState from "@/hooks/use-dialog-state";

type NavbarDialogType = 'add_tenant'

interface NavbarContextType {
    open: NavbarDialogType | null
    setOpen: (str: NavbarDialogType | null) => void
}

const NavbarContext = React.createContext<NavbarContextType | null>(null)

interface Props {
    children: React.ReactNode
}

export default function NavbarProvider({ children }: Props) {
    const [open, setOpen] = useDialogState<NavbarContextType>(null);

    return (
        <NavbarContext value={{ open, setOpen }}>
            {children}
        </NavbarContext>
    )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useNavbar = () => {
    const navbarContext = React.useContext(NavbarContext)

    if (!navbarContext) {
        throw new Error('useUsers has to be used within <SidebarContext>')
    }

    return navbarContext
}
