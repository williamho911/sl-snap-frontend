import { IconEdit } from '@tabler/icons-react'
import { TSubscriptionPlan } from '@/api/subscription'
import { Button } from '@/components/ui/button.tsx'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog.tsx'
import { ScrollArea } from '@/components/ui/scroll-area.tsx'
import SubscriptionPlanForm from '@/features/app/subscription-plan/components/subscription-plan-form.tsx'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow: TSubscriptionPlan
}

export function PlansEditDialog({ open, onOpenChange, currentRow }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className='sm:max-w-md md:max-w-2xl'>
        <DialogHeader className='text-left'>
          <DialogTitle className='flex items-center gap-2'>
            <IconEdit /> Edit Subscription Plan
          </DialogTitle>
          <DialogDescription>
            Update the subscription plan details.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className='h-[26rem] w-full pr-4 -mr-4 py-1'>
          <SubscriptionPlanForm
            isEdit
            planId={currentRow.id}
            data={{
              name: currentRow.name,
              duration: currentRow.duration,
              maxUsers: currentRow.maxUsers,
              maxUserAdmins: currentRow.maxAdmins,
              price: currentRow.price,
              amaQuota: currentRow.amaQuota,
              creditQuota: currentRow.creditQuota,
              outputCost: currentRow.outputCost,
              inputCost: currentRow.inputCost,
            }}
            onSuccess={() => onOpenChange(false)}
          />
        </ScrollArea>
        <DialogFooter className='gap-y-2'>
          <DialogClose asChild>
            <Button variant='outline'>Cancel</Button>
          </DialogClose>
          <Button type='submit' form='subscription-plan-form'>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
