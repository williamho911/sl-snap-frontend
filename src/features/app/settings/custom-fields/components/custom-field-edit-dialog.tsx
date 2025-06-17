import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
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
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { TCustomFieldListSchema } from '@/features/app/settings/custom-fields/schemas/custom-field-list.schema'
import { useQueryClient } from '@tanstack/react-query'
import { GET_PAGINATED_CUSTOM_FIELD_QUERY_KEY, useCustomFieldUpdateMutation } from '@/api/custom-field'

const formSchema = z.object({
  name: z.string().min(1, { message: 'Field name is required.' }),
  description: z.string().min(1, { message: 'Description is required.' }),
})

type CustomFieldEditForm = z.infer<typeof formSchema>

interface Props {
  currentRow?: TCustomFieldListSchema
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CustomFieldEditDialog({ currentRow, open, onOpenChange }: Props) {
  const form = useForm<CustomFieldEditForm>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  })

  const queryClient = useQueryClient()

  const { mutateAsync } = useCustomFieldUpdateMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_CUSTOM_FIELD_QUERY_KEY],
      })
    },
  })

  useEffect(() => {
    if (currentRow) {
      form.setValue('name', currentRow.name || '')
      form.setValue('description', currentRow.description || '')
    }
  }, [currentRow, form])

  const onSubmit = async (values: CustomFieldEditForm) => {
    form.reset()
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
          <DialogTitle>Edit Custom Field</DialogTitle>
          <DialogDescription>
            Make changes to existing custom field info.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className='w-full pr-4 -mr-4 py-1'>
          <Form {...form}>
            <form
              id='custom-field-edit-form'
              onSubmit={form.handleSubmit(onSubmit)}
              className='space-y-4 p-0.5'
            >
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Field Name</FormLabel>
                    <FormControl>
                      <Input
                        type='text'
                        placeholder='Enter field name'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='description'
                render={({ field }) => (
                  <FormItem className='space-y-1'>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder='Short description'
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
        <DialogFooter>
          <Button type='submit' form='custom-field-edit-form'>
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}