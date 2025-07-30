import { ClassificationSchemaAddDialog } from '@/features/app/tenant-settings/classification-schemas/components/classification-schema-action-dialog.tsx'
import { ClassificationSchemaAddChildDialog } from '@/features/app/tenant-settings/classification-schemas/components/classification-schema-add-child-dialog.tsx'
import { ClassificationSchemaDeleteDialog } from '@/features/app/tenant-settings/classification-schemas/components/classification-schema-delete-dialog.tsx'
import { useClassificationSchema } from '@/features/app/tenant-settings/classification-schemas/context/classification-schema-context.tsx'

export function ClassificationSchemaDialogs() {
  const { open, setOpen, currentRow, setCurrentRow } = useClassificationSchema()

  return (
    <>
      <ClassificationSchemaAddDialog
        key='classification-schema-add'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />

      {currentRow && (
        <>
          <ClassificationSchemaAddDialog
            key={`classification-schema-edit-${currentRow.id}`}
            open={open === 'edit'}
            onOpenChange={() => {
              setOpen(null)
              setCurrentRow(null)
            }}
            currentRow={currentRow}
          />

          <ClassificationSchemaAddChildDialog
            key={`classification-schema-add-child-${currentRow.id}`}
            open={open === 'add-child'}
            onOpenChange={() => {
              setOpen(null)
              setCurrentRow(null)
            }}
            parentNode={currentRow}
          />

          <ClassificationSchemaDeleteDialog
            key={`classification-schema-delete-${currentRow.id}`}
            open={open === 'delete'}
            onOpenChange={() => {
              setOpen(null)
              setCurrentRow(null)
            }}
            currentRow={currentRow}
          />
        </>
      )}
    </>
  )
}