import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state.tsx'
import { TClassificationSchemaListSchema } from '@/features/app/tenant-settings/classification-schemas/schemas/classification-schema-list.schema.ts'
import { TClassificationLabel } from '@/features/app/tenant-settings/classification-schemas/schemas/classification-label.schema'

type ClassificationSchemaDialogType = 'delete' | 'add' | 'edit' | 'add-child'

interface ClassificationSchemaContextType {
  open: ClassificationSchemaDialogType | null
  setOpen: (str: ClassificationSchemaDialogType | null) => void
  currentRow: TClassificationSchemaListSchema | null
  setCurrentRow: React.Dispatch<
    React.SetStateAction<TClassificationSchemaListSchema | null>
  >
  selectedItem: TClassificationSchemaListSchema | null
  setSelectedItem: React.Dispatch<
    React.SetStateAction<TClassificationSchemaListSchema | null>
  >
  // Label states
  showAddLabelDialog: boolean
  setShowAddLabelDialog: React.Dispatch<React.SetStateAction<boolean>>
  showEditLabelDialog: boolean
  setShowEditLabelDialog: React.Dispatch<React.SetStateAction<boolean>>
  showDeleteLabelDialog: boolean
  setShowDeleteLabelDialog: React.Dispatch<React.SetStateAction<boolean>>
  editingLabel: TClassificationLabel | null
  setEditingLabel: React.Dispatch<React.SetStateAction<TClassificationLabel | null>>
  deleteLabelId: string | null
  setDeleteLabelId: React.Dispatch<React.SetStateAction<string | null>>
}

interface Props {
  children: React.ReactNode
}

const ClassificationSchemaContext = React.createContext<ClassificationSchemaContextType | null>(
  null
)

export default function ClassificationSchemaProvider({ children }: Props) {
  const [open, setOpen] = useDialogState<ClassificationSchemaDialogType>(null)
  const [currentRow, setCurrentRow] = useState<TClassificationSchemaListSchema | null>(
    null
  )
  const [selectedItem, setSelectedItem] = useState<TClassificationSchemaListSchema | null>(
    null
  )
  
  // Label dialog states
  const [showAddLabelDialog, setShowAddLabelDialog] = useState(false)
  const [showEditLabelDialog, setShowEditLabelDialog] = useState(false)
  const [showDeleteLabelDialog, setShowDeleteLabelDialog] = useState(false)
  const [editingLabel, setEditingLabel] = useState<TClassificationLabel | null>(null)
  const [deleteLabelId, setDeleteLabelId] = useState<string | null>(null)

  return (
    <ClassificationSchemaContext value={{ 
      open, 
      setOpen, 
      currentRow, 
      setCurrentRow, 
      selectedItem, 
      setSelectedItem,
      showAddLabelDialog,
      setShowAddLabelDialog,
      showEditLabelDialog,
      setShowEditLabelDialog,
      showDeleteLabelDialog,
      setShowDeleteLabelDialog,
      editingLabel,
      setEditingLabel,
      deleteLabelId,
      setDeleteLabelId,
    }}>
      {children}
    </ClassificationSchemaContext>
  )
}

export const useClassificationSchemaContext = () => {
  const classificationSchemaContext = React.useContext(ClassificationSchemaContext)

  if (!classificationSchemaContext) {
    throw new Error('useClassificationSchemaContext has to be used within <ClassificationSchemaProvider>')
  }

  return classificationSchemaContext
}

export const useClassificationSchema = () => {
  const classificationSchemaContext = React.useContext(ClassificationSchemaContext)

  if (!classificationSchemaContext) {
    throw new Error('useClassificationSchema has to be used within <ClassificationSchemaContext>')
  }

  return classificationSchemaContext
}