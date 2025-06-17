import { CustomFieldAddDialog } from '@/features/app/settings/custom-fields/components/custom-fields-action-dialog.tsx'
import { useCustomField } from '@/features/app/settings/custom-fields/context/custom-field-context.tsx'

export function CustomFieldsDialogs() {
  const { open, setOpen } = useCustomField()
  return (
    <>
      <CustomFieldAddDialog
        key='custom-field-add'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />
    </>
  )
}
