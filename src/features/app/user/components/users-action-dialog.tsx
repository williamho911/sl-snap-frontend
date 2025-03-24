import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useStore } from '@/store'
import {
  GET_USER_LIST_QUERY_KEY,
  useUserUpdateMutation,
} from '@/api/user/user.hook.ts'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { SelectDropdown } from '@/components/select-dropdown'
import { userTypes } from '../data/data'
import { User } from '../data/schema'

const formSchema = z
  .object({
    email: z
      .string()
      .min(1, { message: 'Email is required.' })
      .email({ message: 'Email is invalid.' }),
    role: z.string().min(1, { message: 'Role is required.' }),
    isEdit: z.boolean(),
  })
  .superRefine(({ isEdit }, ctx) => {
    if (!isEdit || isEdit) {
      // if (password === '') {
      //   ctx.addIssue({
      //     code: z.ZodIssueCode.custom,
      //     message: 'Password is required.',
      //     path: ['password'],
      //   })
      // }
      // if (password.length < 8) {
      //   ctx.addIssue({
      //     code: z.ZodIssueCode.custom,
      //     message: 'Password must be at least 8 characters long.',
      //     path: ['password'],
      //   })
      // }
      //
      // if (!password.match(/[a-z]/)) {
      //   ctx.addIssue({
      //     code: z.ZodIssueCode.custom,
      //     message: 'Password must contain at least one lowercase letter.',
      //     path: ['password'],
      //   })
      // }
      // if (!password.match(/\d/)) {
      //   ctx.addIssue({
      //     code: z.ZodIssueCode.custom,
      //     message: 'Password must contain at least one number.',
      //     path: ['password'],
      //   })
      // }
      //
      // if (password !== confirmPassword) {
      //   ctx.addIssue({
      //     code: z.ZodIssueCode.custom,
      //     message: "Passwords don't match.",
      //     path: ['confirmPassword'],
      //   })
      // }
    }
  })
type UserForm = z.infer<typeof formSchema>

interface Props {
  currentRow?: User
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function UsersActionDialog({ currentRow, open, onOpenChange }: Props) {
  const isEdit = !!currentRow
  const queryClient = useQueryClient()
  const { user, tenant } = useStore.getState()
  const { mutateAsync } = useUserUpdateMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_USER_LIST_QUERY_KEY],
      })
    },
  })
  const form = useForm<UserForm>({
    resolver: zodResolver(formSchema),
    defaultValues: isEdit
      ? {
          ...currentRow,
          isEdit,
        }
      : {
          email: '',
          role: '',
          isEdit,
        },
  })

  const userRoles = userTypes.filter(({ label, value }) => {
    switch (user?.role) {
      case 'superuser': {
        if (tenant?.slug === 'cmrs') {
          return ['superuser', 'admin'].includes(value)
        }
        return ['admin', 'user_admin', 'user'].includes(value)
      }
      case 'admin': {
        if (tenant?.slug === 'cmrs') {
          return ['admin', 'user_admin', 'user'].includes(value)
        }
        return ['user_admin', 'user'].includes(value)
      }
      case 'user_admin': {
        return ['user'].includes(value)
      }
    }
  })

  const onSubmit = async (values: UserForm) => {
    form.reset()
    // const payload: TUpdateUserRequestPayload = {
    //   role: values.role
    // }
    await mutateAsync({ ...values, id: currentRow?.id })
    toast({
      title: 'You submitted the following values:',
      description: (
        <pre className='mt-2 w-[340px] rounded-md bg-slate-950 p-4'>
          <code className='text-white'>{JSON.stringify(values, null, 2)}</code>
        </pre>
      ),
    })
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
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader className='text-left'>
          <DialogTitle>{isEdit ? 'Edit User' : 'Add New User'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Update the user here. ' : 'Create new user here. '}
            Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className='h-[8.25rem] w-full pr-4 -mr-4 py-1'>
          <Form {...form}>
            <form
              id='user-form'
              onSubmit={form.handleSubmit(onSubmit)}
              className='space-y-4 p-0.5'
            >
              <FormField
                control={form.control}
                name='email'
                disabled={true}
                render={({ field }) => (
                  <FormItem className='grid grid-cols-6 items-center gap-x-4 gap-y-1 space-y-0'>
                    <FormLabel className='col-span-2 text-right'>
                      Email
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder='john.doe@gmail.com'
                        className='col-span-4'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className='col-span-4 col-start-3' />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='role'
                render={({ field }) => (
                  <FormItem className='grid grid-cols-6 items-center gap-x-4 gap-y-1 space-y-0'>
                    <FormLabel className='col-span-2 text-right'>
                      Role
                    </FormLabel>
                    <SelectDropdown
                      defaultValue={field.value}
                      onValueChange={field.onChange}
                      placeholder='Select a role'
                      className='col-span-4'
                      items={userRoles.map(({ label, value }) => ({
                        label,
                        value,
                      }))}
                    />
                    <FormMessage className='col-span-4 col-start-3' />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </ScrollArea>
        <DialogFooter>
          <Button type='submit' form='user-form'>
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
