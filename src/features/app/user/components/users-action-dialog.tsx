import * as React from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useStore } from '@/store'
import { useGetTenantsQuery } from '@/api/tenant'
import {
  GET_USER_LIST_QUERY_KEY,
  useUserUpdateMutation,
} from '@/api/user/user.hook.ts'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { MultiSelect } from '@/components/multi-select.tsx'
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
    tenants: z.array(z.string()).optional(),
    isInternal: z.boolean().optional(),
  })
  .superRefine(() => {
    // Add validation logic here if needed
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
  const { data: allTenants } = useGetTenantsQuery({
    pageIndex: 0,
    pageSize: 50,
  })
  const tenantsList = allTenants?.map(({ name, slug }) => ({
    value: slug,
    label: name,
  }))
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
        return ['superuser', 'user_admin', 'user'].includes(value)
      }
      case 'user_admin': {
        return ['user_admin', 'user'].includes(value)
      }
    }
  })

  const selectedRole = form.watch('role')

  const onSubmit = async (values: UserForm) => {
    form.reset()
    // const payload: TUpdateUserRequestPayload = {
    //   role: values.role
    // }
    await mutateAsync({ ...values, id: currentRow?.id })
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
        <ScrollArea className='w-full pr-4 -mr-4 py-1'>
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
                      <FormLabel className=''>Assigned Tenants</FormLabel>
                      <FormControl>
                        <div onClick={(e) => e.stopPropagation()}>
                          <MultiSelect
                            options={tenantsList}
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            placeholder='Select tenants'
                            modalPopover={true}
                          />
                        </div>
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
