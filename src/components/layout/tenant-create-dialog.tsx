import React, { useState } from 'react'
import { z } from 'zod'
import { format } from 'date-fns'
import { useForm } from 'react-hook-form'
import { CalendarIcon, CaretSortIcon, CheckIcon } from '@radix-ui/react-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { IconPlus, IconBuildingPlus } from '@tabler/icons-react'
import { cn } from '@/utils'
import {
  TGetAllSubscriptionPlanResponse,
  useGetPlansQuery,
} from '@/api/subscription'
import {
  GET_USER_TENANT_QUERY_KEY,
  TTenant,
  useCreateTenantMutation,
} from '@/api/tenant'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'

const minDate = new Date()
const maxDate = new Date()
minDate.setHours(0, 0, 0, 0)
maxDate.setHours(0, 0, 0, 0)
maxDate.setMonth(minDate.getMonth() + 12)

const createTenantFormSchema = z.object({
  name: z
    .string()
    .min(2, { message: 'Name must be at least 3 character long' }),
  startDate: z
    .date({
      required_error: 'Start date is required',
      invalid_type_error: 'Start date must be a valid date',
    })
    .min(minDate, { message: 'Start date cannot be earlier than today' })
    .max(maxDate, { message: 'Not allowed' }),
  plan: z.string().min(1, 'Plan is required'),
  discount: z.coerce
    .number()
    .min(0)
    .max(100, 'Discount cannot be more than 100%'),
})

type TenantCreateForm = z.infer<typeof createTenantFormSchema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function TenantCreateDialog({ open, onOpenChange }: Props) {
  const [openPopover, setOpenPopover] = useState(false)
  const [selectedPlan, setSelectedPlan] =
    useState<TGetAllSubscriptionPlanResponse>(null)
  const [calculatedPrice, setCalculatedPrice] = useState<string>(null)
  const [calculatedDiscount, setCalculatedDiscount] = useState(0)
  const queryClient = useQueryClient()
  const form = useForm<TenantCreateForm>({
    resolver: zodResolver(createTenantFormSchema),
    defaultValues: { name: '', startDate: minDate, plan: '', discount: 0 },
  })

  const { data: allPlans, isLoading, error } = useGetPlansQuery()

  const watchPlan = form.watch('plan')
  const watchDiscount = form.watch('discount')
  // Update selected plan when plan changes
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

  const { mutateAsync } = useCreateTenantMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_USER_TENANT_QUERY_KEY],
      })
    },
    onError: async () => {
      console.log('Failed to create tenant')
    },
  })

  const onSubmit = async (values: TenantCreateForm) => {
    console.log('submitting the form', values)
    await mutateAsync(values)
    form.reset()
    onOpenChange(false)
  }

  if (isLoading) return

  const planSelections = allPlans?.map(({ name, id }) => {
    return {
      label: name,
      value: id,
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(state) => {
        form.reset()
        onOpenChange(state)
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <DialogHeader className='text-left'>
          <DialogTitle className='flex items-center gap-2'>
            <IconBuildingPlus /> Create Tenant
          </DialogTitle>
          <DialogDescription>Tenant Creation.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id='tenant-create-form'
            onSubmit={form.handleSubmit(onSubmit)}
            className='space-y-4'
          >
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tenant Name</FormLabel>
                  <FormControl>
                    <Input type='name' placeholder='ACME & Co.' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='plan'
              render={({ field }) => (
                <FormItem className='flex flex-col'>
                  <FormLabel>Plan</FormLabel>
                  <Popover open={openPopover} onOpenChange={setOpenPopover}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant='outline'
                          role='combobox'
                          className={cn(
                            'w-full justify-between',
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
                  <FormDescription>
                    <>
                      {selectedPlan && (
                        <p className='text-sm text-muted-foreground'>
                          Actual plan price: ${selectedPlan.price} for{' '}
                          {selectedPlan.duration} month(s)
                        </p>
                      )}
                    </>
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='discount'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Discount(%)</FormLabel>
                  <FormControl>
                    <Input type='number' placeholder='0' {...field} />
                  </FormControl>
                  <FormDescription>
                    {calculatedPrice && (
                      <p className='text-sm text-primary'>
                        Final price after discount: ${calculatedPrice}
                      </p>
                    )}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='startDate'
              render={({ field }) => (
                <FormItem className='flex flex-col'>
                  <FormLabel>Subscription Start Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'w-full pl-3 text-left font-normal',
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
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className='w-auto p-0' align='start'>
                      <Calendar
                        mode='single'
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date: Date) =>
                          date < new Date() || date < new Date('1900-01-01')
                        }
                      />
                    </PopoverContent>
                  </Popover>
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
          <Button type='submit' form='tenant-create-form'>
            Create <IconPlus />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
