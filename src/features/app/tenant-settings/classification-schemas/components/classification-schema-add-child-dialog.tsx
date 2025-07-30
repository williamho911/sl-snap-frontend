import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import {
  GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY,
  GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY,
  useClassificationSchemaCreateChildMutation,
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
import { TClassificationSchemaListSchema } from '@/features/app/tenant-settings/classification-schemas/schemas/classification-schema-list.schema.ts'

const formSchema = z.object({
  abbreviation: z.string().min(1, { message: 'Abbreviation is required.' }),
  name: z.string().min(1, { message: 'Name is required.' }),
  definition: z.string().min(1, { message: 'Definition is required.' }),
  examples: z.string().optional(),
  status: z.boolean().default(true),
  sortOrder: z.number().optional(),
})

type ClassificationSchemaChildForm = z.infer<typeof formSchema>

interface Props {
  parentNode: TClassificationSchemaListSchema | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ClassificationSchemaAddChildDialog({
  parentNode,
  open,
  onOpenChange,
}: Props) {
  const queryClient = useQueryClient()

  const { mutateAsync: createChild, isPending } = useClassificationSchemaCreateChildMutation({
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY],
      })
      await queryClient.invalidateQueries({
        queryKey: [GET_ALL_CLASSIFICATION_SCHEMA_QUERY_KEY],
      })
    },
  })

  const form = useForm<ClassificationSchemaChildForm>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      abbreviation: '',
      name: '',
      definition: '',
      examples: '',
      status: true,
    },
  })

  const onSubmit = async (values: ClassificationSchemaChildForm) => {
    if (!parentNode) return

    try {
      await createChild({
        parentId: parentNode.id,
        abbreviation: values.abbreviation,
        name: values.name,
        definition: values.definition,
        examples: values.examples,
        status: values.status,
        sortOrder: values.sortOrder,
      })
      form.reset()
      onOpenChange(false)
    } catch (error) {
      console.error('Error creating child:', error)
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
          <DialogTitle>Add Child to &quot;{parentNode?.name}&quot;</DialogTitle>
          <DialogDescription>
            Create a new child classification schema under &quot;{parentNode?.name}&quot;.
            Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className='w-full pr-4 -mr-4 py-1'>
          <Form {...form}>
            <form
              id='classification-schema-child-form'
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
                        placeholder='e.g., MR, TO, TF'
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Short code for this classification (e.g., MR for Miles Related)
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
                name='sortOrder'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sort Order</FormLabel>
                    <FormControl>
                      <Input
                        type='number'
                        placeholder='0'
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                      />
                    </FormControl>
                    <FormDescription>
                      Position among siblings (optional, auto-assigned if not specified)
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
          <Button 
            type='submit' 
            form='classification-schema-child-form'
            disabled={isPending}
          >
            {isPending ? 'Creating...' : 'Create Child'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}