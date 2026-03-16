import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { Button } from '@/components/ui/button'

const classifierItemSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  exclusion: z.string().optional(),
})

type ClassifierItemFormData = z.infer<typeof classifierItemSchema>

interface ClassifierItemDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  item?: { name: string; description: string; exclusion?: string }
  onSave: (data: { name: string; description: string; exclusion?: string }) => void
}

export function ClassifierItemDialog({
  open,
  onOpenChange,
  title,
  item,
  onSave,
}: ClassifierItemDialogProps) {
  const form = useForm<ClassifierItemFormData>({
    resolver: zodResolver(classifierItemSchema),
    defaultValues: {
      name: item?.name || '',
      description: item?.description || '',
      exclusion: item?.exclusion || '',
    },
  })

  React.useEffect(() => {
    if (open) {
      form.reset({
        name: item?.name || '',
        description: item?.description || '',
        exclusion: item?.exclusion || '',
      })
    }
  }, [open, item, form])

  const handleFormSubmit = (values: ClassifierItemFormData) => {
    onSave(values)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={(e) => {
              e.stopPropagation()
              form.handleSubmit(handleFormSubmit)(e)
            }}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name <span className="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Positive" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description <span className="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter detailed description..."
                      className="min-h-[10.5rem] resize-y"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="exclusion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Exclusion (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., Do not classify promotional content or automated bot messages under this label."
                      className="min-h-[10.5rem] resize-y"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
