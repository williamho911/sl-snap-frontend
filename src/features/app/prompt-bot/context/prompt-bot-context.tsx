import React, { useState } from 'react'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema.ts'

interface PromptBotContextType {
  isUploading: boolean | null
  setIsUploading: (value: boolean) => void
  currentRow: TDocumentListSchema | null
  setCurrentRow: React.Dispatch<
    React.SetStateAction<TDocumentListSchema | null>
  >
}

interface Props {
  children: React.ReactNode
}

const PromptBotContext = React.createContext<PromptBotContextType | null>(null)

export default function PromptBotProvider({ children }: Props) {
  const [isUploading, setIsUploading] = useState<boolean | null>(false)
  const [currentRow, setCurrentRow] = useState<TDocumentListSchema | null>(null)

  return (
    <PromptBotContext
      value={{ isUploading, setIsUploading, currentRow, setCurrentRow }}
    >
      {children}
    </PromptBotContext>
  )
}

export const usePromptBot = () => {
  const promptBotContext = React.useContext(PromptBotContext)

  if (!promptBotContext) {
    throw new Error('usePromptBot has to be used within <promptBotContext>')
  }

  return promptBotContext
}
