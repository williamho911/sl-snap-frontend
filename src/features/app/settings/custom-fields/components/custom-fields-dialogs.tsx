import { CustomFieldAddDialog } from '@/features/app/settings/custom-fields/components/custom-fields-action-dialog.tsx'
import { useCustomField } from '@/features/app/settings/custom-fields/context/custom-field-context.tsx'
import { CustomFieldEditDialog } from './custom-field-edit-dialog'

export function CustomFieldsDialogs() {
  const { open, setOpen, currentRow, setCurrentRow } = useCustomField()
  
  return (
    <>
      <CustomFieldAddDialog
        key='custom-field-add'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />

      {currentRow && (
        <CustomFieldEditDialog
          key={`custom-field-edit-${currentRow.id}`}
          open={open === 'edit'}
          onOpenChange={() => {
            setOpen(null)
            setCurrentRow(null)
          }}
          currentRow={currentRow}
        />
      )}
    </>
  )
}