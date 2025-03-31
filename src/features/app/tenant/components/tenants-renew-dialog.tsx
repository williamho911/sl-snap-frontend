import React, { useState } from 'react'
import { format } from 'date-fns'
import { useForm } from 'react-hook-form'
import { CalendarIcon, CaretSortIcon, CheckIcon } from '@radix-ui/react-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { IconClockEdit, IconSend } from '@tabler/icons-react'
import { cn } from '@/utils'
import {
  TGetAllSubscriptionPlanResponse,
  useGetPlansQuery,
  useRenewSubscriptionMutation,
} from '@/api/subscription'
import {
  GET_TENANT_LIST_QUERY_KEY,
  GET_USER_TENANT_QUERY_KEY,
} from '@/api/tenant'
import { Button } from '@/components/ui/button.tsx'
import { Calendar } from '@/components/ui/calendar.tsx'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command.tsx'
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover.tsx'
import { ScrollArea } from '@/components/ui/scroll-area.tsx'
import { Textarea } from '@/components/ui/textarea.tsx'
import {
  TenantListItem,
  TenantRenewSubscriptionForm,
  tenantRenewSubscriptionSchema,
} from '@/features/app/tenant/data/schema.ts'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow: TenantListItem
}

export function TenantsRenewDialog({ open, onOpenChange, currentRow }: Props) {
  const [openPopover, setOpenPopover] = useState(false)
  const [selectedPlan, setSelectedPlan] =
    useState<TGetAllSubscriptionPlanResponse>(null)
  const [calculatedPrice, setCalculatedPrice] = useState<string>(null)
  const queryClient = useQueryClient()
  const { mutateAsync } = useRenewSubscriptionMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_TENANT_LIST_QUERY_KEY],
      })
    },
  })
  const { data: allPlans, isLoading, error } = useGetPlansQuery()
  if (isLoading) return

  const planSelections = allPlans?.map(({ name, id }) => {
    return {
      label: name,
      value: id,
    }
  })

  const form = useForm<TenantRenewSubscriptionForm>({
    resolver: zodResolver(tenantRenewSubscriptionSchema),
    defaultValues: {
      startDate: new Date(),
      plan: currentRow.plan.id,
      discount: 0,
      notes: '',
      tenantId: currentRow.id,
    },
  })

  const watchPlan = form.watch('plan')
  const watchDiscount = form.watch('discount')
  React.useEffect(() => {
    if (allPlans) {
      const plan = allPlans?.find((p) => p.id === watchPlan) || allPlans[0]
      setSelectedPlan(plan)

      if (plan) {
        // Recalculate price with current discount
        const discountAmount = (plan.price * (watchDiscount || 0)) / 100
        const newPrice = plan.price - discountAmount
        setCalculatedPrice(newPrice.toFixed(2))
      }
    }
  }, [watchPlan, watchDiscount])

  const getDate = (value) => {
    const today = new Date(value)
    return today.toDateString()
  }

  const onSubmit = async (values: TenantRenewSubscriptionForm) => {
    await mutateAsync(values)
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(state) => {
        form.reset()
        onOpenChange(state)
      }}
    >
      <DialogContent className='sm:max-w-md md:max-w-2xl'>
        <DialogHeader className='text-left'>
          <DialogTitle className='flex items-center gap-2'>
            <IconClockEdit /> Renew Subscription
          </DialogTitle>
          <DialogDescription>Manage tenant subscription</DialogDescription>
        </DialogHeader>
        <ScrollArea className='h-[25.25rem] w-full pr-4 -mr-4 py-1'>
          <Form {...form}>
            <form
              id='tenant-renew-subscription-form'
              onSubmit={form.handleSubmit(onSubmit)}
              className='space-y-4 p-0.5'
            >
              <FormField
                control={form.control}
                name='currentPlan'
                disabled={true}
                render={({ field }) => (
                  <FormItem className='grid grid-cols-6 items-center gap-x-4 gap-y-1 space-y-0'>
                    <FormLabel className='col-span-2 text-right'>
                      Current Plan
                    </FormLabel>
                    <FormControl>
                      <FormLabel className='col-span-4 text-primary-800 pl-2 font-bold text-sm'>
                        {currentRow.plan.name}
                      </FormLabel>
                    </FormControl>
                    <FormMessage className='col-span-4 col-start-3' />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='expiryDate'
                disabled={true}
                render={({ field }) => (
                  <FormItem className='grid grid-cols-6 items-center gap-x-4 gap-y-1 space-y-0'>
                    <FormLabel className='col-span-2 text-right'>
                      Expiry Date
                    </FormLabel>
                    <FormControl>
                      <FormLabel className='col-span-4 text-primary-800 pl-2 font-bold text-sm'>
                        {getDate(currentRow.subscriptionEndDate)}
                      </FormLabel>
                    </FormControl>
                    <FormMessage className='col-span-4 col-start-3' />
                  </FormItem>
                )}
              />
              {currentRow.status === 'Expired' && (
                <FormField
                  control={form.control}
                  name='startDate'
                  disabled={true}
                  render={({ field }) => (
                    <FormItem className='grid grid-cols-6 items-center gap-x-4 gap-y-1 space-y-0'>
                      <FormLabel className='col-span-2 text-right'>
                        Start Date
                      </FormLabel>
                      <FormControl>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant={'outline'}
                              className={cn(
                                'w-full pl-3 text-left font-normal col-span-4',
                                !field.value && 'text-muted-foreground'
                              )}
                            >
                              {field.value ? (
                                format(field.value, 'MMM d, yyyy')
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className='ml-auto h-4 w-4 opacity-50' />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className='w-auto p-0' align='start'>
                            <Calendar
                              mode='single'
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date: Date) =>
                                date < new Date() ||
                                date < new Date('1900-01-01')
                              }
                            />
                          </PopoverContent>
                        </Popover>
                      </FormControl>
                      <FormMessage className='col-span-4 col-start-3' />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name='plan'
                disabled={true}
                render={({ field }) => (
                  <FormItem className='grid grid-cols-6 items-center gap-x-4 gap-y-1 space-y-0'>
                    <FormLabel className='col-span-2 text-right'>
                      New Plan
                    </FormLabel>
                    <Popover open={openPopover} onOpenChange={setOpenPopover}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant='outline'
                            role='combobox'
                            className={cn(
                              'w-full justify-between col-span-4',
                              !field.value && 'text-muted-foreground'
                            )}
                          >
                            {field.value
                              ? planSelections?.find(
                                  (plan) => plan.value === field.value
                                )?.label
                              : 'Select plan'}
                            <CaretSortIcon className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className='w-full p-0'>
                        <Command>
                          <CommandInput placeholder='Search plan...' />
                          <CommandEmpty>No plan found.</CommandEmpty>
                          <CommandGroup>
                            <CommandList>
                              {planSelections?.map((plan) => (
                                <CommandItem
                                  value={plan.label}
                                  key={plan.value}
                                  onSelect={() => {
                                    console.log('plan changes', plan)
                                    form.setValue('plan', plan.value)
                                    setOpenPopover(false)
                                  }}
                                >
                                  <CheckIcon
                                    className={cn(
                                      'mr-2 h-4 w-4',
                                      plan.value === field.value
                                        ? 'opacity-100'
                                        : 'opacity-0'
                                    )}
                                  />
                                  {plan.label}
                                </CommandItem>
                              ))}
                            </CommandList>
                          </CommandGroup>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {selectedPlan && (
                      <FormDescription className='col-span-4 col-start-3 text-sm text-muted-foreground'>
                        Actual plan price: ${selectedPlan.price} for{' '}
                        {selectedPlan.duration} month(s)
                      </FormDescription>
                    )}
                    <FormMessage className='col-span-4 col-start-3' />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='discount'
                render={({ field }) => (
                  <FormItem className='grid grid-cols-6 items-center gap-x-4 gap-y-1 space-y-0'>
                    <FormLabel className='col-span-2 text-right'>
                      Discount(%)
                    </FormLabel>
                    <FormControl className='col-span-4'>
                      <Input type='number' placeholder='0' {...field} />
                    </FormControl>
                    {calculatedPrice && (
                      <FormDescription className='col-span-4 col-start-3 text-sm text-primary'>
                        Final price after discount: ${calculatedPrice}
                      </FormDescription>
                    )}
                    <FormMessage className='col-span-4 col-start-3' />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='notes'
                render={({ field }) => (
                  <FormItem className='grid grid-cols-6 items-center gap-x-4 gap-y-1 space-y-0'>
                    <FormLabel className='col-span-2 text-right'>
                      Notes
                    </FormLabel>
                    <FormControl className='col-span-4'>
                      <Textarea
                        placeholder=''
                        className='resize-none'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </ScrollArea>
        <DialogFooter className='gap-y-2'>
          <DialogClose asChild>
            <Button variant='outline'>Cancel</Button>
          </DialogClose>
          <Button type='submit' form='tenant-renew-subscription-form'>
            submit <IconSend />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
