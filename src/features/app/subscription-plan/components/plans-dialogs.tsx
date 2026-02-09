import { usePlans } from '@/features/app/subscription-plan/context/plans-context.tsx'
import { PlansEditDialog } from '@/features/app/subscription-plan/components/plans-edit-dialog.tsx'

export function PlansDialogs() {
  const { open, setOpen, currentRow, setCurrentRow } = usePlans()
  return (
    <>
      {currentRow && (
        <PlansEditDialog
          key={`plan-edit-${currentRow.id}`}
          open={open === 'edit'}
          onOpenChange={() => {
            setOpen('edit')
            setTimeout(() => {
              setCurrentRow(null)
            }, 500)
          }}
          currentRow={currentRow}
        />
      )}
    </>
  )
}
