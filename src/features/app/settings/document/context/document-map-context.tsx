import React, { useState } from 'react'
import { TDocumentListSchema } from '@/features/app/settings/document/schemas/document-list.schema.ts'

interface DocumentMapContextType {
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

const DocumentMapContext = React.createContext<DocumentMapContextType | null>(
  null
)

export default function DocumentMapProvider({ children }: Props) {
  const [isUploading, setIsUploading] = useState<boolean | null>(false)
  const [currentRow, setCurrentRow] = useState<TDocumentListSchema | null>(null)

  return (
    <DocumentMapContext
      value={{ isUploading, setIsUploading, currentRow, setCurrentRow }}
    >
      {children}
    </DocumentMapContext>
  )
}

export const useMapDocument = () => {
  const documentMapContext = React.useContext(DocumentMapContext)

  if (!documentMapContext) {
    throw new Error('useMapDocument has to be used within <DocumentMapContext>')
  }

  return documentMapContext
}
