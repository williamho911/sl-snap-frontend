import { Button } from '@/components/ui/button.tsx'
import { Separator } from '@/components/ui/separator.tsx'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet.tsx'
import { TSubscriptionHistoryList } from '@/features/app/subscription-history/schemas/subscription-history-list.schema.ts'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow?: TSubscriptionHistoryList
}
export function SubscriptionHistoryDetailDrawer({
  open,
  onOpenChange,
  currentRow,
}: Props) {
  const getDate = (value) => {
    const today = new Date(value)
    return today.toDateString()
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v)
      }}
    >
      <SheetContent className='flex flex-col'>
        <SheetHeader className='text-left'>
          <SheetTitle>Subscription Details</SheetTitle>
        </SheetHeader>
        <div className='mt-6 space-y-6'>
          <div className='space-y-4'>
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Created On</p>
                <p className={`font-medium`}>
                  {getDate(currentRow?.createdAt)}
                </p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Updated On</p>
                <p className={`font-medium`}>
                  {getDate(currentRow?.updatedAt)}
                </p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Original Price</p>
                <div className='flex items-center gap-1'>
                  <p className='font-medium'>{currentRow?.originalPrice}</p>
                </div>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>
                  Applied Discount (%)
                </p>
                <p className='font-medium'>
                  {currentRow?.discountPercentage} %
                </p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Final Price</p>
                <p className='font-medium'>{currentRow?.finalPrice}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>&nbsp;</p>
                <p className='font-medium'>&nbsp;</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Input Cost (credits/token)</p>
                <p className='font-medium'>{currentRow?.inputCost ?? '-'}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Output Cost (credits/token)</p>
                <p className='font-medium'>{currentRow?.outputCost ?? '-'}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Total Input Tokens</p>
                <p className='font-medium'>{currentRow?.totalInputTokens?.toLocaleString() ?? '-'}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Total Output Tokens</p>
                <p className='font-medium'>{currentRow?.totalOutputTokens?.toLocaleString() ?? '-'}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>AMA Quota</p>
                <p className='font-medium'>{currentRow?.amaQuota ?? '-'}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Credit Quota</p>
                <p className='font-medium'>{currentRow?.creditQuota ?? '-'}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Starting Date</p>
                <p className='font-medium'>{getDate(currentRow?.startDate)}</p>
              </div>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Ending Date</p>
                <p className='font-medium'>{getDate(currentRow?.endDate)}</p>
              </div>
            </div>
            <div className='grid grid-cols-1 gap-4'>
              <div className='space-y-1'>
                <p className='text-sm text-muted-foreground'>Notes</p>
                <p className={`font-medium`}>{currentRow?.notes || '-'}</p>
              </div>
            </div>
          </div>

          <Separator />
          <SheetFooter className='gap-2'>
            <SheetClose asChild>
              <Button variant='outline'>Close</Button>
            </SheetClose>
          </SheetFooter>
        </div>
      </SheetContent>
    </Sheet>
  )
}
