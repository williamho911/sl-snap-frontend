import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { requireRoles } from '@/utils/role-guard'
import { trimConfigNames } from '@/utils/classifier-config'
import { USER_ROLES } from '@/api/user/user.types'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import {
  useCreateClassifierTemplateMutation,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { BarChart3, Tag, Package } from 'lucide-react'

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

const createTemplateFormSchema = z.object({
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

type CreateTemplateFormData = z.infer<typeof createTemplateFormSchema>

export const Route = createFileRoute(
  '/_authenticated/settings/classifiers/new',
)({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('sentiment')

  const form = useForm<CreateTemplateFormData>({
    resolver: zodResolver(createTemplateFormSchema),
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

  const createTemplateMutation = useCreateClassifierTemplateMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFIER_TEMPLATES_QUERY_KEY],
      })
      toast({
        title: 'Success',
        description: 'Template created successfully!',
        variant: 'default',
      })
      navigate({ to: '/settings/classifiers' })
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create template',
        variant: 'destructive',
      })
    },
  })

  const handleSubmit = async (values: CreateTemplateFormData) => {
    await createTemplateMutation.mutateAsync({
      templateName: values.templateName,
      description: values.description,
      sentimentConfig: trimConfigNames(values.sentiments),
      categoryConfig: trimConfigNames(values.categories),
      productConfig: trimConfigNames(values.products),
      sentimentPromptConfig: values.sentimentPromptConfig,
      categoryPromptConfig: values.categoryPromptConfig,
      productPromptConfig: values.productPromptConfig,
      isPublic: values.isPublic,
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

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-primary-800">
        Create Classifier
      </h1>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(handleSubmit, handleInvalidSubmit)}
          className="space-y-6"
        >
          {/* Block 1: Classifier Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Classifier Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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

          {/* Block 2: Classification Types */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="sentiment" className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Sentiment
                <Badge variant={form.watch('sentiments').length > 0 ? 'secondary' : 'outline'} className="ml-1 text-xs">
                  {form.watch('sentiments').length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="category" className="flex items-center gap-2">
                <Tag className="w-4 h-4" />
                Category
                <Badge variant={form.watch('categories').length > 0 ? 'secondary' : 'outline'} className="ml-1 text-xs">
                  {form.watch('categories').length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="product" className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                Product
                <Badge variant={form.watch('products').length > 0 ? 'secondary' : 'outline'} className="ml-1 text-xs">
                  {form.watch('products').length}
                </Badge>
              </TabsTrigger>
            </TabsList>

            {/* Sentiment Tab */}
            <TabsContent value="sentiment" className="mt-4 space-y-4">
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
            <TabsContent value="category" className="mt-4 space-y-4">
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
                          <FormControl><Textarea placeholder='e.g., "uid_002", "App crashed again", "negative", "The mobile app keeps freezing", ...' className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="categoryPromptConfig.exampleOutput" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Example Classification (Optional)</FormLabel>
                          <FormControl><Textarea placeholder="e.g., uid_002 should be Technical Issue because it describes a broken feature." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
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
            <TabsContent value="product" className="mt-4 space-y-4">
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
                          <FormControl><Textarea placeholder='e.g., "uid_003", "Love the rewards", "positive", "Credit card cashback is amazing", ...' className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="productPromptConfig.exampleOutput" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Example Classification (Optional)</FormLabel>
                          <FormControl><Textarea placeholder="e.g., uid_003 should be Credit Card because the user discusses cashback rewards." className="resize-y min-h-[10.5rem] text-sm" {...field} /></FormControl>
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

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-200">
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
                createTemplateMutation.isPending || !form.formState.isValid
              }
            >
              {createTemplateMutation.isPending
                ? 'Creating...'
                : 'Create Classifier'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
