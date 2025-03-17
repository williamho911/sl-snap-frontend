import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { IconAlertTriangle } from '@tabler/icons-react'
import {
  GET_USER_LIST_QUERY_KEY,
  useUserDeleteMutation,
} from '@/api/user/user.hook.ts'
import { toast } from '@/hooks/use-toast.ts'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { User } from '../data/schema'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow: User
}

export function UsersDeleteDialog({ open, onOpenChange, currentRow }: Props) {
  const queryClient = useQueryClient()

  const [value, setValue] = useState('')
  const { mutateAsync } = useUserDeleteMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_USER_LIST_QUERY_KEY],
      })
    },
  })

  const handleDelete = async () => {
    const { data, error } = await mutateAsync(currentRow.id)
    onOpenChange(false)
    if (error) {
      const { code, message } = await error.response.json()
      if (code === 'USER_DELETION_NOT_ALLOWED') {
        toast({
          title: 'Something went wrong',
          description: `${message}`,
        })
        return
      }
    }
    setValue('')
    // if (value.trim() !== currentRow.username) return

    // onOpenChange(false)
    // toast({
    //   title: 'Something went wrong',
    //   description: (`${message}`),
    // })
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      handleConfirm={handleDelete}
      disabled={value.trim() !== currentRow.email}
      title={
        <span className='text-destructive'>
          <IconAlertTriangle
            className='mr-1 inline-block stroke-destructive'
            size={18}
          />{' '}
          Delete User
        </span>
      }
      desc={
        <div className='space-y-4'>
          <p className='mb-2'>
            Are you sure you want to delete ?
            <br />
            This action will permanently remove the user with the role of{' '}
            <span className='font-bold'>
              {currentRow.role.toUpperCase()}
            </span>{' '}
            from the system. This cannot be undone.
          </p>

          <Label className='my-2'>
            Email:
            <Input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder='Enter email to confirm deletion.'
            />
          </Label>

          <Alert variant='destructive'>
            <AlertTitle>Warning!</AlertTitle>
            <AlertDescription>
              Please be carefull, this operation can not be rolled back.
            </AlertDescription>
          </Alert>
        </div>
      }
      confirmText='Delete'
      destructive
    />
  )
}
