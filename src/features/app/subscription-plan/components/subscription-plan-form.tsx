import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  subscriptionPlanFormSchema,
  TSubscriptionPlanFormSchema,
  useCreateSubscriptionPlanMutation,
  useUpdateSubscriptionPlanMutation,
  GET_PAGINATED_PLANS_QUERY_KEY,
} from '@/api/subscription'
import { Button } from '@/components/ui/button'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
type SubscriptionPlanFormValues = z.infer<typeof subscriptionPlanFormSchema>

interface SubscriptionPlanFormProps {
  data?: Partial<SubscriptionPlanFormValues>
  isEdit?: boolean
  planId?: string
  onSuccess?: () => void
}

export default function SubscriptionPlanForm({
  data,
  isEdit = false,
  planId,
  onSuccess,
}: SubscriptionPlanFormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const form = useForm<SubscriptionPlanFormValues>({
    resolver: zodResolver(subscriptionPlanFormSchema),
    defaultValues: {
      ...data,
    },
    mode: 'onChange',
  })

  const { mutateAsync: createPlan } = useCreateSubscriptionPlanMutation({
    onSuccess: async () => {
      await navigate({ to: '/subscription-plans/' })
    },
  })

  const { mutateAsync: updatePlan } = useUpdateSubscriptionPlanMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_PLANS_QUERY_KEY],
      })
      toast({
        title: 'Plan updated',
        description: 'Subscription plan has been updated successfully.',
      })
      onSuccess?.()
    },
  })

  async function onSubmit(formValues: SubscriptionPlanFormValues) {
    if (isEdit && planId) {
      await updatePlan({ id: planId, ...formValues })
    } else {
      await createPlan(formValues)
    }
    form.reset()
  }

  return (
    <Form {...form}>
      <form
        id='subscription-plan-form'
        onSubmit={form.handleSubmit(onSubmit)}
        className='space-y-8'
      >
        <FormField
          control={form.control}
          name='name'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Plan name</FormLabel>
              <FormControl>
                <Input placeholder='demo plan' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='duration'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Plan Duration</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={String(field.value)}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder='Select a plan duration' />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value='1'>1 month</SelectItem>
                  <SelectItem value='3'>3 months</SelectItem>
                  <SelectItem value='6'>6 months</SelectItem>
                  <SelectItem value='5'>5 months</SelectItem>
                  <SelectItem value='12'>12 months</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='maxUsers'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Max Users</FormLabel>
              <FormControl>
                <Input type='number' placeholder='0' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='maxUserAdmins'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Max Admins</FormLabel>
              <FormControl>
                <Input type='number' placeholder='0' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='price'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Price</FormLabel>
              <FormControl>
                <Input type='number' placeholder='0' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='amaQuota'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Agent Quota</FormLabel>
              <FormControl>
                <Input type='number' placeholder='5' {...field} />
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
        {!isEdit && <Button type='submit'>Create Plan</Button>}
      </form>
    </Form>
  )
}
