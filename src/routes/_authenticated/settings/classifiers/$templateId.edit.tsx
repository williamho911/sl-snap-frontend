import React from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import {
  useClassifierTemplateQuery,
  useUpdateClassifierTemplateMutation,
  GET_CLASSIFIER_TEMPLATES_QUERY_KEY,
} from '@/api/classifier-template/classifier-template.hooks'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { ClassifierConfigSection } from '@/features/app/settings/classifier/components/classifier-config-section'

const classifierConfigSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
})

const editTemplateFormSchema = z.object({
  templateName: z.string().min(1, 'Template name is required'),
  description: z.string().optional(),
  introduction: z.string().optional(),
  exampleInput: z.string().optional(),
  exampleOutput: z.string().optional(),
  priority: z.string().optional(),
  sentiments: z
    .array(classifierConfigSchema)
    .min(1, 'At least one sentiment is required'),
  categories: z
    .array(classifierConfigSchema)
    .min(1, 'At least one category is required'),
  products: z
    .array(classifierConfigSchema)
    .min(1, 'At least one product is required'),
  isPublic: z.boolean().optional(),
})

type EditTemplateFormData = z.infer<typeof editTemplateFormSchema>

export const Route = createFileRoute(
  '/_authenticated/settings/classifiers/$templateId/edit',
)({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
  loader: async ({ params }) => {
    return {
      templateId: params.templateId,
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { templateId } = Route.useLoaderData()
  const navigate = useNavigate()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const { data: template, isPending } = useClassifierTemplateQuery(templateId)

  const form = useForm<EditTemplateFormData>({
    resolver: zodResolver(editTemplateFormSchema),
    defaultValues: {
      templateName: '',
      description: '',
      introduction: '',
      exampleInput: '',
      exampleOutput: '',
      priority: '',
      sentiments: [],
      categories: [],
      products: [],
      isPublic: false,
    },
  })

  // Load template data
  React.useEffect(() => {
    if (template) {
      form.reset({
        templateName: template.templateName,
        description: template.description || '',
        introduction: template.introduction || '',
        exampleInput: template.exampleInput || '',
        exampleOutput: template.exampleOutput || '',
        priority: template.priority || '',
        sentiments: template.sentimentConfig,
        categories: template.categoryConfig,
        products: template.productConfig,
        isPublic: template.isPublic,
      })
    }
  }, [template, form])

  const updateTemplateMutation = useUpdateClassifierTemplateMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFIER_TEMPLATES_QUERY_KEY],
      })
      toast({
        title: 'Success',
        description: 'Template updated successfully!',
        variant: 'default',
      })
      navigate({ to: '/settings/classifiers' })
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update template',
        variant: 'destructive',
      })
    },
  })

  const handleSubmit = async (values: EditTemplateFormData) => {
    await updateTemplateMutation.mutateAsync({
      templateId: templateId,
      payload: {
        templateName: values.templateName,
        description: values.description,
        sentimentConfig: values.sentiments,
        categoryConfig: values.categories,
        productConfig: values.products,
        introduction: values.introduction || undefined,
        exampleInput: values.exampleInput || undefined,
        exampleOutput: values.exampleOutput || undefined,
        priority: values.priority || undefined,
        isPublic: values.isPublic,
      },
    })
  }

  if (isPending) return <>Loading...</>

  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold tracking-tight text-primary-800 mb-4">
        Edit Classifier
      </h1>

      <div>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            {/* Template Name */}
            <FormField
              control={form.control}
              name="templateName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">
                    Classifier Name <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Banking Customer Feedback"
                      className="text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">
                    Description (Optional)
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe what this classifier is used for..."
                      className="resize-none h-16 text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Prompt Configuration */}
            <div className="space-y-4 border rounded-lg p-4 bg-gray-50">
              <h4 className="text-sm font-medium text-gray-900">Prompt Configuration</h4>

              <FormField
                control={form.control}
                name="introduction"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">Introduction (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., You are a sentiment analyst. Using the data provided, perform sentiment analysis on each record."
                        className="resize-none h-20 text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 grid-cols-2">
                <FormField
                  control={form.control}
                  name="exampleInput"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm">Example Input (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder='e.g., "uid_001", "Great service!", "positive", "I love the app", "John", "2025-01-01", "c001", "US", "Acme"'
                          className="resize-none h-20 text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="exampleOutput"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm">Example Classification (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder='e.g., uid_001 should be classified as Positive because the comment expresses satisfaction with the service.'
                          className="resize-none h-20 text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">Priority Instruction (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Focus on detecting negative sentiment first, then classify the rest."
                        className="text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <ClassifierConfigSection
              title="Sentiment Configuration"
              description="Define sentiments for classification"
              fieldName="sentiments"
              items={form.watch('sentiments')}
              form={form}
              error={form.formState.errors.sentiments?.message}
            />

            <ClassifierConfigSection
              title="Category Configuration"
              description="Define categories for classification"
              fieldName="categories"
              items={form.watch('categories')}
              form={form}
              error={form.formState.errors.categories?.message}
            />

            <ClassifierConfigSection
              title="Product Configuration"
              description="Define products for classification"
              fieldName="products"
              items={form.watch('products')}
              form={form}
              error={form.formState.errors.products?.message}
            />

            <div className="flex justify-end gap-3 pt-3 mt-2 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigate({ to: '/settings/classifiers' })
                }
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  updateTemplateMutation.isPending || !form.formState.isValid
                }
              >
                {updateTemplateMutation.isPending
                  ? 'Updating...'
                  : 'Update Classifier'}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  )
}
