import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state.tsx'
import { TSubscriptionHistoryList } from '@/features/app/subscription-history/schemas/subscription-history-list.schema.ts'

type SubscriptionHistoryDialogType = 'Detail' | 'Usage' | 'Adjust'
interface SubscriptionHistoryContextType {
  open: SubscriptionHistoryDialogType | null
  setOpen: (str: SubscriptionHistoryDialogType | null) => void
  currentRow: TSubscriptionHistoryList | null
  setCurrentRow: React.Dispatch<
    React.SetStateAction<TSubscriptionHistoryList | null>
  >
}

const SubscriptionHistoryContext =
  React.createContext<SubscriptionHistoryContextType | null>(null)

interface Props {
  children: React.ReactNode
}

export default function SubscriptionHistoryProvider({ children }: Props) {
  const [open, setOpen] = useDialogState<SubscriptionHistoryDialogType>(null)
  const [currentRow, setCurrentRow] = useState<TSubscriptionHistoryList | null>(
    null
  )

  return (
    <SubscriptionHistoryContext
      value={{ open, setOpen, currentRow, setCurrentRow }}
    >
      {children}
    </SubscriptionHistoryContext>
  )
}

export const useSubscriptionHistory = () => {
  const subscriptionHistoryContext = React.useContext(
    SubscriptionHistoryContext
  )

  if (!subscriptionHistoryContext) {
    throw new Error(
      'useSubscriptionHistory has to be used within <SubscriptionHistoryContext>'
    )
  }

  return subscriptionHistoryContext
}
