import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { useClassificationSchema } from '../context/classification-schema-context'
import { useClassificationSchemaUpdateMutation } from '@/api/classification-schema'
import { useQueryClient } from '@tanstack/react-query'
import { GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY } from '@/api/classification-schema/classification-schema.hooks'
import { toast } from '@/hooks/use-toast'
import { Save, FileText } from 'lucide-react'
import { ClassificationLabelsSection } from './classification-labels-section'

const formSchema = z.object({
  abbreviation: z.string().min(1, 'Abbreviation is required'),
  name: z.string().min(1, 'Name is required'),
  definition: z.string().min(1, 'Definition is required'),
  examples: z.string().optional(),
  status: z.boolean(),
})

type FormData = z.infer<typeof formSchema>

export function ClassificationSchemaDetailView() {
  const { selectedItem } = useClassificationSchema()
  const [hasChanges, setHasChanges] = useState(false)
  const queryClient = useQueryClient()
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      abbreviation: '',
      name: '',
      definition: '',
      examples: '',
      status: true,
    },
  })

  const updateMutation = useClassificationSchemaUpdateMutation({
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Classification schema updated successfully',
      })
      setHasChanges(false)
      queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFICATION_SCHEMA_TREE_QUERY_KEY],
      })
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update classification schema: ${error.message}`,
        variant: 'destructive',
      })
    },
  })

  // Reset form when selected item changes
  useEffect(() => {
    if (selectedItem) {
      form.reset({
        abbreviation: selectedItem.abbreviation,
        name: selectedItem.name,
        definition: selectedItem.definition,
        examples: selectedItem.examples || '',
        status: selectedItem.status,
      })
      setHasChanges(false)
    }
  }, [selectedItem, form])

  // Watch for form changes
  useEffect(() => {
    const subscription = form.watch((values, { name }) => {
      if (selectedItem && name) {
        const currentValues = {
          abbreviation: selectedItem.abbreviation,
          name: selectedItem.name,
          definition: selectedItem.definition,
          examples: selectedItem.examples || '',
          status: selectedItem.status,
        }
        
        const formValues = {
          abbreviation: values.abbreviation || '',
          name: values.name || '',
          definition: values.definition || '',
          examples: values.examples || '',
          status: values.status ?? true,
        }
        
        const hasChanged = Object.keys(currentValues).some(
          key => currentValues[key as keyof typeof currentValues] !== formValues[key as keyof typeof formValues]
        )
        
        setHasChanges(hasChanged)
      }
    })
    
    return () => subscription.unsubscribe()
  }, [form, selectedItem])

  const onSubmit = async (data: FormData) => {
    if (!selectedItem) return
    
    try {
      await updateMutation.mutateAsync({
        id: selectedItem.id,
        ...data,
      })
    } catch (error) {
      // Error handling is done in mutation options
    }
  }

  if (!selectedItem) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No item selected</h3>
          <p className="text-gray-500">
            Select a classification schema from the tree to view and edit its details.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b bg-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="font-mono text-slate-600 border-slate-300">
                {selectedItem.abbreviation}
              </Badge>
              <h2 className="text-xl font-semibold text-gray-900">{selectedItem.name}</h2>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Level {selectedItem.level} • 
              {selectedItem.path || 'Root'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* <Badge variant={selectedItem.status ? 'default' : 'secondary'}>
              {selectedItem.status ? 'Active' : 'Inactive'}
            </Badge> */}
            {hasChanges && (
              <Button
                onClick={form.handleSubmit(onSubmit)}
                disabled={updateMutation.isPending}
                size="sm"
                className="gap-2"
              >
                <Save className="h-4 w-4" />
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="abbreviation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Abbreviation</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., WO, AO, TS" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter classification schema name" {...field} />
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
                      placeholder="Enter classification schema definition"
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="examples"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Examples</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter examples or sample keywords (optional)"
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
              name="status"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between">
                  <FormLabel>Status</FormLabel>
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

        {/* Labels Section */}
        <div className="border-t pt-6 mt-6">
          <ClassificationLabelsSection schemaId={selectedItem.id} />
        </div>
      </div>
    </div>
  )
}