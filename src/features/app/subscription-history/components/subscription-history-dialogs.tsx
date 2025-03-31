import { SubscriptionHistoryDetailDrawer } from '@/features/app/subscription-history/components/subscription-history-detail-drawer.tsx'
import { useSubscriptionHistory } from '@/features/app/subscription-history/context/subscription-history-context.tsx'

export function SubscriptionHistoryDialogs() {
  const { open, setOpen, currentRow, setCurrentRow } = useSubscriptionHistory()

  return (
    <>
      {currentRow && (
        <SubscriptionHistoryDetailDrawer
          key={`subscription-detail-${currentRow.id}`}
          open={open === 'Detail'}
          onOpenChange={() => {
            setOpen('Detail')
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
