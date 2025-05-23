import React, { useState } from 'react'
import { TDocumentListSchema } from '@/features/app/settings/document/schemas/document-list.schema.ts'

interface DocumentContextType {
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

const DocumentContext = React.createContext<DocumentContextType | null>(null)

export default function DocumentProvider({ children }: Props) {
  const [isUploading, setIsUploading] = useState<boolean | null>(false)
  const [currentRow, setCurrentRow] = useState<TDocumentListSchema | null>(null)

  return (
    <DocumentContext
      value={{ isUploading, setIsUploading, currentRow, setCurrentRow }}
    >
      {children}
    </DocumentContext>
  )
}

export const useDocument = () => {
  const documentContext = React.useContext(DocumentContext)

  if (!documentContext) {
    throw new Error('useDocument has to be used within <DocumentContext>')
  }

  return documentContext
}
