import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state.tsx'
import { Tenant } from '@/features/app/tenant/data/schema'
import { User } from '@/features/app/user/data/schema'

type TenantsDialogType = 'create' | 'edit' | 'delete'

interface TenantsContextType {
  open: TenantsDialogType | null
  setOpen: (str: TenantsDialogType | null) => void
  currentRow: Tenant | null
  setCurrentRow: React.Dispatch<React.SetStateAction<Tenant | null>>
}

const TenantsContext = React.createContext<TenantsContextType | null>(null)

interface Props {
  children: React.ReactNode
}

export default function TenantsProvider({ children }: Props) {
  const [open, setOpen] = useDialogState<TenantsDialogType>(null)
  const [currentRow, setCurrentRow] = useState<User | null>(null)

  return (
    <TenantsContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </TenantsContext>
  )
}

export const useTenants = () => {
  const tenantsContext = React.useContext(TenantsContext)

  if (!tenantsContext) {
    throw new Error('useTenants has to be used within <tenantsContext>')
  }

  return tenantsContext
}
