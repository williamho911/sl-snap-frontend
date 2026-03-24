import { IconEdit } from '@tabler/icons-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import {
  adjustSubscriptionFormSchema,
  TAdjustSubscriptionFormSchema,
  useAdjustSubscriptionMutation,
  GET_PAGINATED_SUBSCRIPTION_QUERY_KEY,
} from '@/api/subscription'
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form.tsx'
import { Input } from '@/components/ui/input.tsx'
import { toast } from '@/hooks/use-toast.ts'
import { TSubscriptionHistoryList } from '@/features/app/subscription-history/schemas/subscription-history-list.schema.ts'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow: TSubscriptionHistoryList
}

export function SubscriptionHistoryAdjustDialog({
  open,
  onOpenChange,
  currentRow,
}: Props) {
  const queryClient = useQueryClient()
  const form = useForm<TAdjustSubscriptionFormSchema>({
    resolver: zodResolver(adjustSubscriptionFormSchema),
    defaultValues: {
      amaQuota: currentRow.amaQuota ?? 0,
      creditQuota: currentRow.creditQuota ?? 0,
      outputCost: currentRow.outputCost ?? 0,
      inputCost: currentRow.inputCost ?? 0,
    },
  })

  const { mutateAsync: adjustSubscription } = useAdjustSubscriptionMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_SUBSCRIPTION_QUERY_KEY],
      })
      toast({
        title: 'Subscription adjusted',
        description: 'Subscription has been adjusted successfully.',
      })
      onOpenChange(false)
    },
  })

  async function onSubmit(formValues: TAdjustSubscriptionFormSchema) {
    try {
      await adjustSubscription({ id: currentRow.id, ...formValues })
    } catch {
      toast({
        title: 'Failed to adjust subscription',
        description: 'An error occurred. Please try again.',
        variant: 'destructive',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader className='text-left'>
          <DialogTitle className='flex items-center gap-2'>
            <IconEdit /> Adjust Subscription
          </DialogTitle>
          <DialogDescription>
            Adjust quota and cost values for this subscription.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id='adjust-subscription-form'
            onSubmit={form.handleSubmit(onSubmit)}
            className='space-y-4'
          >
            <FormField
              control={form.control}
              name='amaQuota'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Agent Quota</FormLabel>
                  <FormControl>
                    <Input type='number' placeholder='0' {...field} />
                  </FormControl>
                  <FormDescription>Number of AI agent sessions available.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='creditQuota'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Credit Quota</FormLabel>
                  <FormControl>
                    <Input type='number' placeholder='0' {...field} />
                  </FormControl>
                  <FormDescription>Total credits available for this period.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='outputCost'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Output Cost</FormLabel>
                  <FormControl>
                    <Input type='number' placeholder='0' {...field} />
                  </FormControl>
                  <FormDescription>Credits charged per unit of output generated.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='inputCost'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Input Cost</FormLabel>
                  <FormControl>
                    <Input type='number' placeholder='0' {...field} />
                  </FormControl>
                  <FormDescription>Credits charged per unit of input processed.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        <DialogFooter className='gap-y-2'>
          <DialogClose asChild>
            <Button variant='outline'>Cancel</Button>
          </DialogClose>
          <Button type='submit' form='adjust-subscription-form'>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
