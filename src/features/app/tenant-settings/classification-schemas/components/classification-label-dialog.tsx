import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form'
import {
  classificationLabelCreateSchema,
  TClassificationLabelCreate,
  TClassificationLabel,
} from '../schemas/classification-label.schema'

interface ClassificationLabelDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: TClassificationLabelCreate) => void
  editingLabel?: TClassificationLabel | null
  isLoading?: boolean
}

export function ClassificationLabelDialog({
  open,
  onOpenChange,
  onSubmit,
  editingLabel,
  isLoading = false,
}: ClassificationLabelDialogProps) {
  const form = useForm<TClassificationLabelCreate>({
    resolver: zodResolver(classificationLabelCreateSchema),
    defaultValues: {
      name: '',
      definition: '',
      keywords: '',
      status: true,
    },
  })

  // Reset form when dialog opens/closes or when editing label changes
  useEffect(() => {
    if (open) {
      if (editingLabel) {
        form.reset({
          name: editingLabel.name,
          definition: editingLabel.definition,
          keywords: editingLabel.keywords,
          status: editingLabel.status,
        })
      } else {
        form.reset({
          name: '',
          definition: '',
          keywords: '',
          status: true,
        })
      }
    }
  }, [open, editingLabel, form])

  const handleSubmit = (data: TClassificationLabelCreate) => {
    onSubmit(data)
    if (!editingLabel) {
      form.reset()
    }
  }

  const title = editingLabel ? 'Edit Classification Label' : 'Add Classification Label'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter label name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="definition"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Definition</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe what this label represents"
                      className="min-h-[80px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="keywords"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Keywords</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="keyword1, keyword2, keyword3"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Enter comma-separated keywords that relate to this label
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Status</FormLabel>
                    <FormDescription>
                      Enable or disable this classification label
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

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Saving...' : (editingLabel ? 'Update' : 'Create')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}