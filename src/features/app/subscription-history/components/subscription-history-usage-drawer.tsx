import { IconBolt, IconInfoCircle, IconRobot } from '@tabler/icons-react'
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

interface UsageCardProps {
  icon: React.ReactNode
  label: string
  spent: number
  total: number
}

function UsageCard({ icon, label, spent, total }: UsageCardProps) {
  const remaining = Math.max(total - spent, 0)
  const percentage = total > 0 ? Math.min(Math.round((spent / total) * 100), 100) : 0

  return (
    <div className='rounded-lg border bg-card p-4 space-y-3'>
      <div className='flex items-center gap-2 font-semibold'>
        {icon}
        <span>{label}</span>
      </div>
      <div className='flex justify-between text-sm'>
        <span className='text-muted-foreground'>Spent</span>
        <span className='text-muted-foreground'>Remaining</span>
      </div>
      <div className='flex justify-between'>
        <span className='font-bold text-lg'>{spent.toLocaleString()}</span>
        <span className='font-bold text-lg text-blue-600'>{remaining.toLocaleString()}</span>
      </div>
      <Progress value={percentage} className='h-2' />
      <p className='text-xs text-muted-foreground'>
        {percentage}% used of {total.toLocaleString()}
      </p>
    </div>
  )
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

  const planCreditQuota = currentRow?.subscriptionPlan?.creditQuota ?? 0
  const planAmaQuota = currentRow?.subscriptionPlan?.amaQuota ?? 0
  const creditSpent = Math.max(planCreditQuota - (currentRow?.creditQuota ?? planCreditQuota), 0)
  const amaSpent = Math.max(planAmaQuota - (currentRow?.amaQuota ?? planAmaQuota), 0)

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
          <UsageCard
            icon={<IconBolt size={18} className='text-blue-500' />}
            label='Credit Quota'
            spent={creditSpent}
            total={planCreditQuota}
          />
          <UsageCard
            icon={<IconRobot size={18} className='text-violet-500' />}
            label='Agent Usage'
            spent={amaSpent}
            total={planAmaQuota}
          />
          <p className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
            Tokens
          </p>
          <div className='grid grid-cols-2 gap-4'>
            <div className='rounded-lg border bg-card p-4 space-y-1'>
              <div className='flex items-center gap-1'>
                <p className='text-sm text-muted-foreground'>Input Usage</p>
                <div className='relative group'>
                  <IconInfoCircle size={14} className='text-muted-foreground cursor-help' />
                  <div className='pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 rounded-md bg-foreground px-3 py-1.5 text-xs text-background opacity-0 group-hover:opacity-100 transition-opacity'>
                    Total number of tokens sent to the AI model as input (prompts, context, and instructions).
                  </div>
                </div>
              </div>
              <p className='font-bold text-lg'>
                {currentRow?.totalInputTokens != null
                  ? currentRow.totalInputTokens.toLocaleString()
                  : '-'}
              </p>
            </div>
            <div className='rounded-lg border bg-card p-4 space-y-1'>
              <div className='flex items-center gap-1'>
                <p className='text-sm text-muted-foreground'>Output Usage</p>
                <div className='relative group'>
                  <IconInfoCircle size={14} className='text-muted-foreground cursor-help' />
                  <div className='pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 rounded-md bg-foreground px-3 py-1.5 text-xs text-background opacity-0 group-hover:opacity-100 transition-opacity'>
                    Total number of tokens generated by the AI model as output (responses and results).
                  </div>
                </div>
              </div>
              <p className='font-bold text-lg'>
                {currentRow?.totalOutputTokens != null
                  ? currentRow.totalOutputTokens.toLocaleString()
                  : '-'}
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
