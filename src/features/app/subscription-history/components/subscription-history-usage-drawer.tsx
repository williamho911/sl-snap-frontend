import { IconBolt, IconBrandWechat, IconCategoryPlus, IconCoins } from '@tabler/icons-react'
import { Button } from '@/components/ui/button.tsx'
import { Progress } from '@/components/ui/progress.tsx'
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

export function SubscriptionHistoryUsageDrawer({
  open,
  onOpenChange,
  currentRow,
}: Props) {
  const getDate = (value: string | Date | undefined) => {
    if (!value) return '-'
    return new Date(value).toDateString()
  }

  const inputTokens = Number(currentRow?.totalInputTokens ?? 0)
  const outputTokens = Number(currentRow?.totalOutputTokens ?? 0)
  const inputCost = currentRow?.inputCost ?? 0
  const outputCost = currentRow?.outputCost ?? 0
  const planCreditQuota = currentRow?.subscriptionPlan?.creditQuota ?? 0

  const chatCredits = inputTokens * inputCost + outputTokens * outputCost
  const chatTokens = inputTokens + outputTokens

  const classifierInputTokens = Number(currentRow?.classifierInputTokens ?? 0)
  const classifierOutputTokens = Number(currentRow?.classifierOutputTokens ?? 0)
  const classifierCredits = classifierInputTokens * inputCost + classifierOutputTokens * outputCost
  const classifierTokens = classifierInputTokens + classifierOutputTokens

  const totalCreditsSpent = chatCredits + classifierCredits
  const totalCreditsRemaining = currentRow?.creditQuota ?? 0
  const totalCredits = totalCreditsSpent + totalCreditsRemaining
  const totalTokens = chatTokens + classifierTokens
  const percentUsed =
    totalCredits > 0
      ? Math.min(Math.round((totalCreditsSpent / totalCredits) * 100), 100)
      : 0

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v)
      }}
    >
      <SheetContent className='flex flex-col overflow-y-auto'>
        <SheetHeader className='text-left'>
          <SheetTitle>Usage</SheetTitle>
          <p className='text-sm text-muted-foreground'>
            {getDate(currentRow?.startDate)} – {new Date().toDateString()}
          </p>
        </SheetHeader>

        <div className='mt-6 space-y-4'>
          <p className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
            Credits
          </p>

          {/* Total card — full width with progress bar */}
          <div className='rounded-lg border bg-muted/40 p-4 space-y-3'>
            <div className='flex items-center gap-2 font-semibold'>
              <span className='inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100'>
                <IconCoins size={16} className='text-blue-600' />
              </span>
              <span>Total</span>
            </div>
            <div className='flex justify-between text-xs text-muted-foreground'>
              <span>Spent</span>
              <span>Remaining</span>
            </div>
            <div className='flex justify-between items-center'>
              <span className='font-bold text-xl'>{totalCreditsSpent.toLocaleString()}</span>
              <span className='font-bold text-xl text-blue-600'>
                {totalCreditsRemaining.toLocaleString()}
              </span>
            </div>
            <Progress value={percentUsed} className='h-2' />
            <div className='flex justify-between text-xs text-muted-foreground'>
              <span className='flex items-center gap-1'>
                <IconBolt size={12} />
                {totalTokens.toLocaleString()} tokens
              </span>
              <span>{percentUsed}% used</span>
            </div>
          </div>

          {/* Chat + Classifier cards — 2 column */}
          <div className='grid grid-cols-2 gap-3'>
            {/* Chat card */}
            <div className='rounded-lg border bg-muted/40 p-4 space-y-2'>
              <div className='flex items-center gap-2 font-semibold text-sm'>
                <span className='inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-100'>
                  <IconBrandWechat size={14} className='text-blue-600' />
                </span>
                <span>Chat</span>
              </div>
              <p className='font-bold text-lg'>{chatCredits.toLocaleString()}</p>
              <p className='text-xs text-muted-foreground flex items-center gap-1'>
                <IconBolt size={12} />
                {chatTokens.toLocaleString()} tokens
              </p>
            </div>

            {/* Classifier card */}
            <div className='rounded-lg border bg-muted/40 p-4 space-y-2'>
              <div className='flex items-center gap-2 font-semibold text-sm'>
                <span className='inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-100'>
                  <IconCategoryPlus size={14} className='text-amber-600' />
                </span>
                <span>Classifier</span>
              </div>
              <p className='font-bold text-lg'>{classifierCredits.toLocaleString()}</p>
              <p className='text-xs text-muted-foreground flex items-center gap-1'>
                <IconBolt size={12} />
                {classifierTokens.toLocaleString()} tokens
              </p>
            </div>
          </div>
        </div>

        <div className='mt-auto pt-6 space-y-4'>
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
