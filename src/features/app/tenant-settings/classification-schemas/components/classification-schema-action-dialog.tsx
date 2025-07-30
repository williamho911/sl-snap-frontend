import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import {
  GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY,
  GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY,
  useClassificationSchemaCreateMutation,
  useClassificationSchemaUpdateMutation,
} from '@/api/classification-schema'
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea.tsx'

const formSchema = z.object({
  id: z.string().optional(),
  abbreviation: z.string().min(1, { message: 'Abbreviation is required.' }),
  name: z.string().min(1, { message: 'Name is required.' }),
  definition: z.string().min(1, { message: 'Definition is required.' }),
  examples: z.string().optional(),
  status: z.boolean().default(true),
  isEdit: z.boolean().optional(),
})

type ClassificationSchemaForm = z.infer<typeof formSchema>

interface Props {
  currentRow?: { id: string; abbreviation: string; name: string; definition: string; examples?: string; status: boolean }
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ClassificationSchemaAddDialog({
  currentRow,
  open,
  onOpenChange,
}: Props) {
  const isEdit = !!currentRow
  const queryClient = useQueryClient()

  const { mutateAsync: createSchema } = useClassificationSchemaCreateMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY],
      })
      await queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY],
      })
    },
  })

  const { mutateAsync: updateSchema } = useClassificationSchemaUpdateMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY],
      })
      await queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY],
      })
    },
  })

  const form = useForm<ClassificationSchemaForm>({
    resolver: zodResolver(formSchema),
    defaultValues: isEdit
      ? {
          ...currentRow,
          isEdit,
        }
      : {
          abbreviation: '',
          name: '',
          definition: '',
          examples: '',
          status: true,
          isEdit,
        },
  })

  const onSubmit = async (values: ClassificationSchemaForm) => {
    try {
      if (isEdit && currentRow) {
        await updateSchema({
          id: currentRow.id,
          abbreviation: values.abbreviation,
          name: values.name,
          definition: values.definition,
          examples: values.examples,
          status: values.status,
        })
      } else {
        await createSchema({
          abbreviation: values.abbreviation,
          name: values.name,
          definition: values.definition,
          examples: values.examples,
          status: values.status,
        })
      }
      form.reset()
      onOpenChange(false)
    } catch (error) {
      console.error('Error submitting form:', error)
    }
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
          <DialogTitle>
            {isEdit ? 'Edit Classifier Type' : 'Add New Classifier Type'}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update the classifier type here. '
              : 'Create new classifier type here. '}
            Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className='w-full pr-4 -mr-4 py-1'>
          <Form {...form}>
            <form
              id='classification-schema-form'
              onSubmit={form.handleSubmit(onSubmit)}
              className='space-y-4 p-0.5'
            >
              <FormField
                control={form.control}
                name='abbreviation'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Abbreviation</FormLabel>
                    <FormControl>
                      <Input
                        type='text'
                        placeholder='e.g., WO, AO, TS, MR, TO, TF'
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Short code for this classification (e.g., WO for Welcome Offer)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        type='text'
                        placeholder='Enter classifier name'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='definition'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Definition</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder='Enter classifier definition'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='examples'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Examples</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder='Enter examples or sample keywords (optional)'
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Optional examples or keywords that help identify this classification
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='status'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-center justify-between rounded-lg border p-4'>
                    <div className='space-y-0.5'>
                      <FormLabel className='text-base'>
                        Status
                      </FormLabel>
                      <FormDescription>
                        Enable or disable this classifier type
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </ScrollArea>
        <DialogFooter>
          <Button type='submit' form='classification-schema-form'>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}