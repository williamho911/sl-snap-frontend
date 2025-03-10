import React, { useState } from 'react'
import { TSubscriptionPlan } from '@/api/subscription'
import useDialogState from '@/hooks/use-dialog-state.tsx'
import { Tenant } from '@/features/app/tenant/data/schema.ts'

type PlansDialogType = 'create' | 'edit'

interface PlansContextType {
  open: PlansDialogType | null
  setOpen: (str: PlansDialogType | null) => void
  currentRow: Tenant | null
  setCurrentRow: React.Dispatch<React.SetStateAction<Tenant | null>>
}

const PlansContext = React.createContext<PlansContextType | null>(null)

interface Props {
  children: React.ReactNode
}

export default function PlansProvider({ children }: Props) {
  const [open, setOpen] = useDialogState<PlansDialogType>(null)
  const [currentRow, setCurrentRow] = useState<TSubscriptionPlan | null>(null)

  return (
    <PlansContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </PlansContext>
  )
}

export const usePlans = () => {
  const plansContext = React.useContext(PlansContext)

  if (!plansContext) {
    throw new Error('usePlans has to be used within <plansContext>')
  }

  return plansContext
}
