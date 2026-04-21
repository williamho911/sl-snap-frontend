import React, { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { requireRoles } from '@/utils/role-guard'
import { trimConfigNames } from '@/utils/classifier-config'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { BarChart3, Tag, Package } from 'lucide-react'
import { ClassifierConfigSection } from '@/features/app/settings/classifier/components/classifier-config-section'

const classifierConfigSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  exclusion: z.string().optional(),
})

const promptConfigSchema = z.object({
  introduction: z.string().min(1, 'Introduction is required'),
  exampleInput: z.string().optional(),
  exampleOutput: z.string().optional(),
  priority: z.string().optional(),
})

const editTemplateFormSchema = z.object({
  templateName: z.string().min(1, 'Template name is required'),
  description: z.string().optional(),
  sentiments: z
    .array(classifierConfigSchema)
    .min(1, 'At least one sentiment is required'),
  sentimentPromptConfig: promptConfigSchema,
  categories: z
    .array(classifierConfigSchema)
    .min(1, 'At least one category is required'),
  categoryPromptConfig: promptConfigSchema,
  products: z
    .array(classifierConfigSchema)
    .min(1, 'At least one product is required'),
  productPromptConfig: promptConfigSchema,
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
  const [activeTab, setActiveTab] = useState('sentiment')

  const { data: template, isPending } = useClassifierTemplateQuery(templateId)

  const form = useForm<EditTemplateFormData>({
    resolver: zodResolver(editTemplateFormSchema),
    defaultValues: {
      templateName: '',
      description: '',
      sentiments: [],
      sentimentPromptConfig: { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
      categories: [],
      categoryPromptConfig: { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
      products: [],
      productPromptConfig: { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
      isPublic: false,
    },
  })

  // Load template data
  React.useEffect(() => {
    if (template) {
      form.reset({
        templateName: template.templateName,
        description: template.description || '',
        sentiments: template.sentimentConfig,
        sentimentPromptConfig: template.sentimentPromptConfig || { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
        categories: template.categoryConfig,
        categoryPromptConfig: template.categoryPromptConfig || { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
        products: template.productConfig,
        productPromptConfig: template.productPromptConfig || { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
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
        sentimentConfig: trimConfigNames(values.sentiments),
        categoryConfig: trimConfigNames(values.categories),
        productConfig: trimConfigNames(values.products),
        sentimentPromptConfig: values.sentimentPromptConfig,
        categoryPromptConfig: values.categoryPromptConfig,
        productPromptConfig: values.productPromptConfig,
        isPublic: values.isPublic,
      },
    })
  }

  const handleInvalidSubmit = () => {
    const errors = form.formState.errors
    if (errors.sentiments || errors.sentimentPromptConfig) {
      setActiveTab('sentiment')
    } else if (errors.categories || errors.categoryPromptConfig) {
      setActiveTab('category')
    } else if (errors.products || errors.productPromptConfig) {
      setActiveTab('product')
    }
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
            onSubmit={form.handleSubmit(handleSubmit, handleInvalidSubmit)}
            className="space-y-4"
          >
            {/* Block 1: Classifier Info Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Classifier Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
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
                          className="resize-y min-h-[10.5rem] text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Block 2: Tabs for Sentiment / Category / Product */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="sentiment" className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Sentiment
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {form.watch('sentiments').length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="category" className="flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Category
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {form.watch('categories').length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="product" className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Product
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {form.watch('products').length}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              {/* Sentiment Tab */}
              <TabsContent value="sentiment" className="space-y-4">
                <ClassifierConfigSection
                  title="Sentiment Configuration"
                  description="Define sentiments for classification"
                  fieldName="sentiments"
                  items={form.watch('sentiments')}
                  form={form}
                  error={form.formState.errors.sentiments?.message}
                />
                <div className="space-y-3 border rounded-lg p-4">
                  <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Prompt Configuration</h4>
                    <FormField control={form.control} name="sentimentPromptConfig.introduction" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Introduction <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Textarea placeholder="e.g., You are a sentiment analyst. Analyze each record for emotional tone." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid gap-4 grid-cols-2">
                      <FormField control={form.control} name="sentimentPromptConfig.exampleInput" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Example Input (Optional)</FormLabel>
                          <FormControl><Textarea placeholder='e.g., "uid_001", "Great service!", "positive", "I love the app", ...' className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="sentimentPromptConfig.exampleOutput" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Example Classification (Optional)</FormLabel>
                          <FormControl><Textarea placeholder="e.g., uid_001 should be Positive because the comment expresses satisfaction." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="sentimentPromptConfig.priority" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Priority Instruction (Optional)</FormLabel>
                        <FormControl><Textarea placeholder="e.g., Focus on detecting negative sentiment first." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                      </FormItem>
                    )} />
                </div>
              </TabsContent>

              {/* Category Tab */}
              <TabsContent value="category" className="space-y-4">
                <ClassifierConfigSection
                  title="Category Configuration"
                  description="Define categories for classification"
                  fieldName="categories"
                  items={form.watch('categories')}
                  form={form}
                  error={form.formState.errors.categories?.message}
                />
                <div className="space-y-3 border rounded-lg p-4">
                  <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Prompt Configuration</h4>
                    <FormField control={form.control} name="categoryPromptConfig.introduction" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Introduction <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Textarea placeholder="e.g., You are a topic classifier. Categorize each record by subject matter." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid gap-4 grid-cols-2">
                      <FormField control={form.control} name="categoryPromptConfig.exampleInput" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Example Input (Optional)</FormLabel>
                          <FormControl><Textarea placeholder='e.g., "uid_001", "The login page is broken", "bug report", ...' className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="categoryPromptConfig.exampleOutput" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Example Classification (Optional)</FormLabel>
                          <FormControl><Textarea placeholder="e.g., uid_001 should be Technical Issue because it describes a broken feature." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="categoryPromptConfig.priority" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Priority Instruction (Optional)</FormLabel>
                        <FormControl><Textarea placeholder="e.g., Prioritize complaint categories over praise categories." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                      </FormItem>
                    )} />
                </div>
              </TabsContent>

              {/* Product Tab */}
              <TabsContent value="product" className="space-y-4">
                <ClassifierConfigSection
                  title="Product Configuration"
                  description="Define products for classification"
                  fieldName="products"
                  items={form.watch('products')}
                  form={form}
                  error={form.formState.errors.products?.message}
                />
                <div className="space-y-3 border rounded-lg p-4">
                  <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Prompt Configuration</h4>
                    <FormField control={form.control} name="productPromptConfig.introduction" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Introduction <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Textarea placeholder="e.g., You are a product classifier. Identify which product each record refers to." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid gap-4 grid-cols-2">
                      <FormField control={form.control} name="productPromptConfig.exampleInput" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Example Input (Optional)</FormLabel>
                          <FormControl><Textarea placeholder='e.g., "uid_001", "I love the mobile app", "product feedback", ...' className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="productPromptConfig.exampleOutput" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Example Classification (Optional)</FormLabel>
                          <FormControl><Textarea placeholder="e.g., uid_001 should be Mobile App because the comment mentions the app." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="productPromptConfig.priority" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Priority Instruction (Optional)</FormLabel>
                        <FormControl><Textarea placeholder="e.g., Default to the primary product if the comment is ambiguous." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                      </FormItem>
                    )} />
                </div>
              </TabsContent>
            </Tabs>

            {/* Bottom buttons */}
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
