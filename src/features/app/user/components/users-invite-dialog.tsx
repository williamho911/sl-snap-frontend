import { useEffect } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { IconMailPlus, IconSend } from '@tabler/icons-react'
import { useStore } from '@/store'
import { useGetTenantsQuery } from '@/api/tenant'
import {
  GET_USER_LIST_QUERY_KEY,
  useUserInviteMutation,
  useTenantInfoQuery,
} from '@/api/user/user.hook.ts'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { MultiSelect } from '@/components/multi-select.tsx'
import { SelectDropdown } from '@/components/select-dropdown'
import { useUsers } from '@/features/app/user/context/users-context.tsx'
import { userTypes } from '../data/data'

const formSchema = z
  .object({
    email: z
      .string()
      .min(1, { message: 'Email is required.' })
      .email({ message: 'Email is invalid.' }),
    role: z.string().min(1, { message: 'Role is required.' }),
    tenants: z.array(z.string()).optional(),
    isInternal: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (
        data.role === 'admin' &&
        (!data.tenants || data.tenants.length === 0)
      ) {
        return false
      }
      return true
    },
    {
      message: 'Tenants are required',
      path: ['tenants'],
    }
  )
type UserInviteForm = z.infer<typeof formSchema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function UsersInviteDialog({ open, onOpenChange }: Props) {
  const { setOpen } = useUsers()
  const { data: allTenants } = useGetTenantsQuery({
    pageIndex: 0,
    pageSize: 50,
  })
  const tenantsList = allTenants?.map(({ name, slug }) => ({
    value: slug,
    label: name,
  }))

  const queryClient = useQueryClient()
  const { user, tenant } = useStore.getState()
  const { mutateAsync } = useUserInviteMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_USER_LIST_QUERY_KEY],
      })
    },
  })

  const form = useForm<UserInviteForm>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '', role: '', tenants: [], isInternal: false },
  })

  const selectedRole = form.watch('role')

  useEffect(() => {
    if (selectedRole === 'superuser') {
      form.setValue('tenants', [])
    }
  }, [selectedRole, form])

  const { data: tenantInfo, isLoading: isTenantInfoLoading } = useTenantInfoQuery()
  const isPrimaryTenant = tenantInfo?.isPrimaryTenant ?? false

  const userRoles = userTypes.filter(({ label, value }) => {
    // Skip superuser filter while tenant info is loading to avoid flickering
    if (value === 'superuser' && !isTenantInfoLoading && (!isPrimaryTenant || user?.role !== 'superuser')) {
      return false
    }

    switch (user?.role) {
      case 'superuser': {
        return ['superuser', 'user_admin', 'user'].includes(value)
      }
      case 'user_admin': {
        return ['user_admin', 'user'].includes(value)
      }
    }
  })

  const onSubmit = async (values: UserInviteForm) => {
    const { data, error } = await mutateAsync(values)
    onOpenChange(false)
    if (error) {
      const { code } = await error.response.json()
      if (code === 'MAX_USER_LIMIT_REACHED') setOpen('warning')
      return
    }
    form.reset()
  }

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
            <IconMailPlus /> Invite User
          </DialogTitle>
          <DialogDescription>
            Invite new user to join your team by sending them an email
            invitation. Assign a role to define their access level.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id='user-invite-form'
            onSubmit={form.handleSubmit(onSubmit)}
            className='space-y-4'
          >
            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type='email'
                      placeholder='eg: john.doe@gmail.com'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='role'
              render={({ field }) => (
                <FormItem className='space-y-1'>
                  <FormLabel>Role</FormLabel>
                  <SelectDropdown
                    defaultValue={field.value}
                    onValueChange={field.onChange}
                    placeholder='Select a role'
                    items={userRoles}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            {selectedRole === 'admin' && (
              <FormField
                control={form.control}
                name='tenants'
                render={({ field }) => (
                  <FormItem className=''>
                    <FormLabel>Assign Tenants</FormLabel>
                    <FormControl>
                      <MultiSelect
                        options={tenantsList}
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        placeholder='Select tenants'
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {user?.role === 'superuser' && (
              <FormField
                control={form.control}
                name='isInternal'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-center gap-2 space-y-0'>
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className='text-sm font-normal'>
                      Mark as internal user
                    </FormLabel>
                  </FormItem>
                )}
              />
            )}
          </form>
        </Form>
        <DialogFooter className='gap-y-2'>
          <DialogClose asChild>
            <Button variant='outline'>Cancel</Button>
          </DialogClose>
          <Button type='submit' form='user-invite-form'>
            Invite <IconSend />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
