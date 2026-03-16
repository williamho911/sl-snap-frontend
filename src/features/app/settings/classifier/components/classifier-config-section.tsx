import React, { useState } from 'react'
import { UseFormReturn } from 'react-hook-form'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormLabel, FormMessage } from '@/components/ui/form'
import { ClassifierItemCard } from './classifier-item-card'
import { ClassifierItemDialog } from './classifier-item-dialog'

type ClassifierItem = {
  name: string
  description: string
  exclusion?: string
}

interface ClassifierConfigSectionProps {
  title: string
  description: string
  fieldName: 'sentiments' | 'categories' | 'products'
  items: ClassifierItem[]
  form: UseFormReturn<any>
  error?: string
}

export function ClassifierConfigSection({
  title,
  description,
  fieldName,
  items,
  form,
  error,
}: ClassifierConfigSectionProps) {
  const [dialogState, setDialogState] = useState<{
    open: boolean
    index: number | null
    item?: ClassifierItem
  }>({
    open: false,
    index: null,
  })

  const openDialog = (index: number | null = null) => {
    const item = index !== null ? items[index] : undefined
    setDialogState({
      open: true,
      index,
      item,
    })
  }

  const closeDialog = () => {
    setDialogState({
      open: false,
      index: null,
    })
  }

  const handleSaveItem = (data: ClassifierItem) => {
    if (dialogState.index !== null) {
      // Edit existing item
      const updatedItems = [...items]
      updatedItems[dialogState.index] = data
      form.setValue(fieldName, updatedItems, { shouldValidate: true })
    } else {
      // Add new item
      form.setValue(fieldName, [...items, data], { shouldValidate: true })
    }
    closeDialog()
  }

  const handleDeleteItem = (index: number) => {
    form.setValue(
      fieldName,
      items.filter((_, i) => i !== index),
      { shouldValidate: true }
    )
  }

  const getDialogTitle = () => {
    const type = title.replace(' Configuration', '')
    return dialogState.index !== null ? `Edit ${type}` : `Add ${type}`
  }

  return (
    <>
      <div className="space-y-2 border border-gray-200 rounded-lg p-4 bg-gray-50/50">
        <div className="flex items-center justify-between">
          <div>
            <FormLabel className="text-sm font-medium">
              {title} <span className="text-red-500">*</span>
            </FormLabel>
            <p className="text-xs text-gray-500 mt-0.5">{description}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openDialog()}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add {title.replace(' Configuration', '')}
          </Button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="grid gap-2">
          {items.map((item, index) => (
            <ClassifierItemCard
              key={index}
              number={index + 1}
              name={item.name}
              description={item.description}
              exclusion={item.exclusion}
              onEdit={() => openDialog(index)}
              onDelete={() => handleDeleteItem(index)}
            />
          ))}
          {items.length === 0 && (
            <div className="text-center py-6 text-gray-500 text-xs border border-dashed border-gray-300 rounded bg-white">
              No {title.toLowerCase()} added yet. Click "Add {title.replace(' Configuration', '')}" to get started.
            </div>
          )}
        </div>
      </div>

      <ClassifierItemDialog
        open={dialogState.open}
        onOpenChange={(open) => !open && closeDialog()}
        title={getDialogTitle()}
        item={dialogState.item}
        onSave={handleSaveItem}
      />
    </>
  )
}
