import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import {
  subscriptionPlanFormSchema,
  TSubscriptionPlanFormSchema,
  useCreateSubscriptionPlanMutation,
} from '@/api/subscription'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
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
import { MultiSelect } from '@/components/multi-select.tsx'

type SubscriptionPlanFormValues = z.infer<typeof TSubscriptionPlanFormSchema>

const moduleList = [
    { value: 'dashboard', label: 'Dashboard' },
    { value: 'prompt_bot', label: 'Prompt Bot' },
    { value: 'reply_recommend', label: 'Replies Recommendation' },
    { value: 'ama', label: 'AMA' },
]

export default function SubscriptionPlanForm({ data }) {
  const navigate = useNavigate()
  const form = useForm<subscriptionPlanFormSchema>({
    resolver: zodResolver(subscriptionPlanFormSchema),
    defaultValues: { ...data, modules: moduleList.map(m => m.value) },
    mode: 'onChange',
  })

  const { mutateAsync } = useCreateSubscriptionPlanMutation({
    onSuccess: async () => {
      await navigate({ to: '/subscription-plans/' })
    },
  })

  async function onSubmit(formValues: SubscriptionPlanFormValues) {
      console.log(formValues)
    const { data, error } = await mutateAsync(formValues)
    if (error) {
      const { code, message } = await error.response.json()
      if (code === 'MAX_USER_LIMIT_REACHED') setOpen('warning')
      return
    }
    form.reset()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-8'>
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
              <Select onValueChange={field.onChange} defaultValue={field.value}>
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
          name='modules'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Modules</FormLabel>
              <FormControl>
                <MultiSelect
                  options={moduleList}
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  placeholder='Select modules'
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type='submit'>Create</Button>
      </form>
    </Form>
  )
}
