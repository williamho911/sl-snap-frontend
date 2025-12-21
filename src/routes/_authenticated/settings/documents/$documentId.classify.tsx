import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useState } from 'react'
import { documentService } from '@/api/document'
import { useCreateDocumentClassifierMutation, GET_PAGINATED_DOCUMENT_QUERY_KEY } from '@/api/document'
import { TDocumentListSchema } from '@/features/app/prompt-bot/schemas/document-list.schema'
import { useToast } from '@/hooks/use-toast'
import { useQueryClient } from '@tanstack/react-query'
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
  FormDescription,
} from '@/components/ui/form'
import { Plus, Trash2, Save, FileText, Upload } from 'lucide-react'
import { 
  useClassifierTemplatesQuery, 
  useCreateClassifierTemplateMutation,
  useDeleteClassifierTemplateMutation,
  ClassifierTemplate,
  GET_CLASSIFIER_TEMPLATES_QUERY_KEY
} from '@/api/classifier-template'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

const sentimentSchema = z.object({
  name: z.string().min(1, 'Sentiment name is required'),
  description: z.string().min(1, 'Sentiment description is required'),
})

const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  description: z.string().min(1, 'Category description is required'),
})

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  description: z.string().min(1, 'Product description is required'),
})

const classifierFormSchema = z.object({
  datasetIdentifier: z.string().min(1, 'Dataset Identifier is required'),
  sentiments: z.array(sentimentSchema).min(1, 'At least one sentiment is required'),
  categories: z.array(categorySchema).min(1, 'At least one category is required'),
  products: z.array(productSchema).min(1, 'At least one product is required'),
})

type ClassifierFormData = z.infer<typeof classifierFormSchema>

const getFileExtensionFromMimeType = (mimeType: string): string => {
  const mimeToExtension: Record<string, string> = {
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-excel': 'xls',
    'text/csv': 'csv',
    'application/pdf': 'pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/msword': 'doc',
    'text/plain': 'txt',
    'application/json': 'json',
    'application/xml': 'xml',
    'text/xml': 'xml',
  }
  
  return mimeToExtension[mimeType] || mimeType.split('/')[1] || mimeType
}

export const Route = createFileRoute('/_authenticated/settings/documents/$documentId/classify')({
  loader: async ({ params }) => {
    const { documentId } = params
    const documentDetail = await documentService.getDocument(documentId)

    return {
      documentId,
      documentDetail,
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const data: { documentId: string; documentDetail: TDocumentListSchema } = Route.useLoaderData()
  const router = useRouter()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Template state
  const [saveTemplateDialogOpen, setSaveTemplateDialogOpen] = useState(false)
  const [loadTemplateDialogOpen, setLoadTemplateDialogOpen] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const [templateDescription, setTemplateDescription] = useState('')
  const [useTemplateDirectly, setUseTemplateDirectly] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)

  const form = useForm<ClassifierFormData>({
    resolver: zodResolver(classifierFormSchema),
    defaultValues: {
      datasetIdentifier: '',
      sentiments: [{ name: 'Positive', description: '' }],
      categories: [{ name: 'Product Related Discussion', description: '' }],
      products: [{ name: 'Credit Card', description: '' }],
    },
  })

  const createClassifierMutation = useCreateDocumentClassifierMutation({
    onSuccess: (result: any) => {
      console.log('🎉 Classifier creation successful:', result)
      
      // Invalidate document list query to refresh the status
      queryClient.invalidateQueries({ queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY] })
      
      // Enhanced success message with task ID from backend response
      const taskId = result?.taskId || result?.classificationJob?.job_id || result?.classificationJob?.task_id
      const successMessage = taskId 
        ? `Classification job queued successfully! Task ID: ${taskId}`
        : 'Document classifier created and classification job has been queued!'
      
      toast({
        title: 'Success',
        description: successMessage,
        variant: 'default',
      })
      router.history.back()
    },
    onError: (error: any) => {
      console.error('❌ Classifier creation failed:', error)
      
      toast({
        title: 'Error',
        description: error.message || 'Failed to create document classifier',
        variant: 'destructive',
      })
    },
  })

  // Template hooks
  const { data: templates = [], refetch: refetchTemplates } = useClassifierTemplatesQuery({ includePublic: true })

  const saveTemplateMutation = useCreateClassifierTemplateMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_CLASSIFIER_TEMPLATES_QUERY_KEY] })
      toast({
        title: 'Success',
        description: 'Classifier template saved successfully!',
        variant: 'default',
      })
      setSaveTemplateDialogOpen(false)
      setTemplateName('')
      setTemplateDescription('')
      refetchTemplates()
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save classifier template',
        variant: 'destructive',
      })
    },
  })

  const deleteTemplateMutation = useDeleteClassifierTemplateMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_CLASSIFIER_TEMPLATES_QUERY_KEY] })
      toast({
        title: 'Success',
        description: 'Template deleted successfully!',
        variant: 'default',
      })
      refetchTemplates()
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete template',
        variant: 'destructive',
      })
    },
  })

  // Template functions
  const saveAsTemplate = async () => {
    if (!templateName.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a template name',
        variant: 'destructive',
      })
      return
    }

    const formValues = form.getValues()
    await saveTemplateMutation.mutateAsync({
      templateName: templateName.trim(),
      description: templateDescription.trim() || undefined,
      sentimentConfig: formValues.sentiments,
      categoryConfig: formValues.categories,
      productConfig: formValues.products,
      isPublic: false, // Default to private
    })
  }

  const loadTemplate = (template: ClassifierTemplate) => {
    form.setValue('sentiments', template.sentimentConfig)
    form.setValue('categories', template.categoryConfig)
    form.setValue('products', template.productConfig)
    
    toast({
      title: 'Success',
      description: `Template "${template.templateName}" loaded for editing!`,
      variant: 'default',
    })
    
    setLoadTemplateDialogOpen(false)
    setUseTemplateDirectly(false)
    setSelectedTemplateId(null)
  }

  const useTemplateDirectlyHandler = (template: ClassifierTemplate) => {
    setSelectedTemplateId(template.id)
    setUseTemplateDirectly(true)
    
    toast({
      title: 'Template Selected',
      description: `Template "${template.templateName}" will be used directly for classification!`,
      variant: 'default',
    })
    
    setLoadTemplateDialogOpen(false)
  }

  const deleteTemplate = async (templateId: string) => {
    if (window.confirm('Are you sure you want to delete this template?')) {
      await deleteTemplateMutation.mutateAsync(templateId)
    }
  }

  const buildSentimentPrompt = (sentiments: { name: string; description: string }[]) => {
    const sentimentsList = sentiments
      .map((sent, index) => `**${index + 1}. ${sent.name}**: ${sent.description}`)
      .join('\n    ')

    
    return `Using the data provided (each line formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name'), 
    perform sentiment analysis and spaminess detection. 

    Return a JSON list with the following fields:
    - uid: Unique identifier
    - sentiment_scores: A dictionary with keys "Positive", "Neutral", and "Negative", each mapped to a score between 0 and 1 (1 = 100% confidence in classification)

    ### **Sentiments:**

    ${sentimentsList}

    **Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown:**

    Example response:
      [
        {
          "uid": "...",
          "sentiment_scores": {"Positive": 0.8, "Neutral": 0.1, "Negative": 0.1},
          "main_sentiment": "..."
        }
      ]`
  }

  const buildCategoryPrompt = (categories: { name: string; description: string }[]) => {
    const categoriesList = categories
      .map((cat, index) => `**${index + 1}. ${cat.name}**: ${cat.description}`)
      .join('\n    ')
    
    return `Using the provided data (formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name'), choose the most relevant category based on the specified financial topics and their criteria. Include the category ID for the classification. If the discussion does not fit any category, classify it as "Unsure"

    ### **Categories:**

    ${categoriesList}

    If the post is unclear or does not fit into any of the above categories. then set category_id: 999 & category_name: Unsure

    Use this structure to accurately classify each line.

    **Do not miss important keywords. Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown:**

    [
        {
        "uid": "...",
        "category_id": "..",
        "category_name": ".."
        }
    ]`
  }

  const buildProductPrompt = (products: { name: string; description: string }[]) => {
    const productsList = products
      .map((prod, index) => `**${index + 1}. ${prod.name}**: ${prod.description}`)
      .join('\n    ')
    
    return `Using the provided data (formatted as 'uid', 'original_post_title', 'original_sentiment', 'comment_message', 'commenter_name', 'comment_date', 'comment_id', 'country', 'brand_name').

    **Important:** Focus on identifying whether the content involves {brand_name} Bank and its services or products.**

    ### **Products:**

    ${productsList}

    If the post is unclear or does not fit into any of the above product categories. then set product_id: 9999 & product_name: Unsure


    Use this structure to accurately classify each line.

    **Do not miss important keywords. Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown:**

    [
        {
        "uid": "...",
        "product_id": "..",
        "product_name": ".."
        }
    ]`
  }

  const handleSubmit = async (values: ClassifierFormData) => {
    console.log('📝 Starting classifier submission with form values:', values)
    
    let classifierPayload: {
      documentId: string
      datasetIdentifier: string
      templateId?: string
      sentimentPrompt?: string
      categoryPrompt?: string
      productPrompt?: string
    }

    if (useTemplateDirectly && selectedTemplateId) {
      console.log('🎯 Using template directly:', selectedTemplateId)
      classifierPayload = {
        documentId: data.documentId,
        datasetIdentifier: values.datasetIdentifier,
        templateId: selectedTemplateId,
      }
      
      console.log('🚀 Submitting classifier with template:', {
        documentId: classifierPayload.documentId,
        datasetIdentifier: classifierPayload.datasetIdentifier,
        templateId: classifierPayload.templateId,
      })
    } else {
      console.log('📝 Building prompts manually from form data')
      const sentimentPrompt = buildSentimentPrompt(values.sentiments)
      const categoryPrompt = buildCategoryPrompt(values.categories)
      const productPrompt = buildProductPrompt(values.products)

      console.log('🔍 Generated prompts:')
      console.log('📊 Sentiment prompt length:', sentimentPrompt.length)
      console.log('📂 Category prompt length:', categoryPrompt.length)
      console.log('🏷️ Product prompt length:', productPrompt.length)
      
      classifierPayload = {
        documentId: data.documentId,
        datasetIdentifier: values.datasetIdentifier,
        sentimentPrompt: sentimentPrompt,
        categoryPrompt: categoryPrompt,
        productPrompt: productPrompt,
      }
      
      console.log('🚀 Submitting classifier payload:', {
        documentId: classifierPayload.documentId,
        datasetIdentifier: classifierPayload.datasetIdentifier,
        promptLengths: {
          sentiment: classifierPayload.sentimentPrompt.length,
          category: classifierPayload.categoryPrompt.length,
          product: classifierPayload.productPrompt.length,
        }
      })
    }
    
    createClassifierMutation.mutate(classifierPayload)
  }

  const addSentiment = () => {
    const currentSentiments = form.getValues('sentiments')
    form.setValue('sentiments', [...currentSentiments, { name: '', description: '' }])
  }

  const removeSentiment = (index: number) => {
    const currentSentiments = form.getValues('sentiments')
    if (currentSentiments.length > 1) {
      form.setValue('sentiments', currentSentiments.filter((_, i) => i !== index))
    }
  }

  const addCategory = () => {
    const currentCategories = form.getValues('categories')
    form.setValue('categories', [...currentCategories, { name: '', description: '' }])
  }

  const removeCategory = (index: number) => {
    const currentCategories = form.getValues('categories')
    if (currentCategories.length > 1) {
      form.setValue('categories', currentCategories.filter((_, i) => i !== index))
    }
  }

  const addProduct = () => {
    const currentProducts = form.getValues('products')
    form.setValue('products', [...currentProducts, { name: '', description: '' }])
  }

  const removeProduct = (index: number) => {
    const currentProducts = form.getValues('products')
    if (currentProducts.length > 1) {
      form.setValue('products', currentProducts.filter((_, i) => i !== index))
    }
  }
  
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold tracking-tight text-primary-800 mb-6">
        Add Classifier
      </h1>
      
      {/* Document Info */}
      <div className="mb-6">
        <div className="flex items-center space-x-4">
          <div>
            <span className="text-sm font-medium text-gray-700">Document Name:</span>
            <span className="ml-2 text-sm text-gray-900 font-bold">{data.documentDetail.name}</span>
          </div>
          <div className="text-gray-300">•</div>
          <div>
            <span className="text-sm font-medium text-gray-700">Type:</span>
            <span className="ml-2 text-sm text-gray-900 uppercase font-bold">
              {getFileExtensionFromMimeType(data.documentDetail.mime)}
            </span>
          </div>
        </div>
      </div>

      {/* Document Classifier Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Classifier Configuration</h3>
          
          {/* Template Actions */}
          <div className="flex gap-2">
            <Dialog open={loadTemplateDialogOpen} onOpenChange={setLoadTemplateDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Load Template
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Load Classifier Template</DialogTitle>
                  <DialogDescription>
                    Choose a saved template to load its configuration into the form.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  {templates.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">
                      No templates found. Create your first template by configuring classifiers and saving.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {templates.map((template) => (
                        <div
                          key={template.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                        >
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{template.templateName}</h4>
                            {template.description && (
                              <p className="text-xs text-gray-500 mt-1">{template.description}</p>
                            )}
                            <div className="flex gap-4 text-xs text-gray-400 mt-2">
                              <span>Sentiments: {template.sentimentConfig.length}</span>
                              <span>Categories: {template.categoryConfig.length}</span>
                              <span>Products: {template.productConfig.length}</span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => loadTemplate(template)}
                              disabled={saveTemplateMutation.isPending}
                            >
                              Load
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => deleteTemplate(template.id)}
                              disabled={deleteTemplateMutation.isPending}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={saveTemplateDialogOpen} onOpenChange={setSaveTemplateDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  Save as Template
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                  <DialogTitle>Save Classifier Template</DialogTitle>
                  <DialogDescription>
                    Save the current classifier configuration as a reusable template.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="space-y-2">
                    <label htmlFor="templateName" className="text-sm font-medium">
                      Template Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="templateName"
                      placeholder="e.g., Banking Customer Feedback"
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="templateDescription" className="text-sm font-medium">
                      Description (Optional)
                    </label>
                    <Textarea
                      id="templateDescription"
                      placeholder="Describe what this template is used for..."
                      value={templateDescription}
                      onChange={(e) => setTemplateDescription(e.target.value)}
                      className="resize-none h-20"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSaveTemplateDialogOpen(false)
                      setTemplateName('')
                      setTemplateDescription('')
                    }}
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={saveAsTemplate}
                    disabled={!templateName.trim() || saveTemplateMutation.isPending}
                  >
                    {saveTemplateMutation.isPending ? 'Saving...' : 'Save Template'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="datasetIdentifier"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormLabel>Dataset Identifier <span className="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Enter dataset identifier" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <FormLabel className="text-base font-medium">Sentiment Configuration <span className="text-red-500">*</span></FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addSentiment}
                  className="flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Sentiment
                </Button>
              </div>
              <FormDescription>
                Define sentiments for classification. Each will be automatically numbered (1, 2, 3...).
              </FormDescription>
              {form.formState.errors.sentiments && (
                <p className="text-sm text-red-600">{form.formState.errors.sentiments.message}</p>
              )}
              
              <div className="space-y-4">
                {form.watch('sentiments').map((sentiment, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <h4 className="font-medium text-gray-900">Sentiment #{index + 1}</h4>
                      </div>
                      {form.watch('sentiments').length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeSentiment(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    
                    <FormField
                      control={form.control}
                      name={`sentiments.${index}.name`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Sentiment Name <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., Positive"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name={`sentiments.${index}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Sentiment Description <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Enter detailed description for this sentiment..."
                              className="min-h-[100px] resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Provide specific criteria and examples for this sentiment.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>
            </div>

            <hr className="border-gray-300" />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <FormLabel className="text-base font-medium">Category Configuration <span className="text-red-500">*</span></FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addCategory}
                  className="flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Category
                </Button>
              </div>
              <FormDescription>
                Define categories for classification. Each will be automatically numbered (1, 2, 3...).
              </FormDescription>
              {form.formState.errors.categories && (
                <p className="text-sm text-red-600">{form.formState.errors.categories.message}</p>
              )}
              
              <div className="space-y-4">
                {form.watch('categories').map((category, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <h4 className="font-medium text-gray-900">Category #{index + 1}</h4>
                      </div>
                      {form.watch('categories').length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeCategory(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    
                    <FormField
                      control={form.control}
                      name={`categories.${index}.name`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Category Name <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., Product Related Discussion"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name={`categories.${index}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Category Description <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Enter detailed description for this category..."
                              className="min-h-[100px] resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Provide specific criteria and examples. You can use {'{brand_name}'} as a placeholder.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>
            </div>

            <hr className="border-gray-300" />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <FormLabel className="text-base font-medium">Product Configuration <span className="text-red-500">*</span></FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addProduct}
                  className="flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </Button>
              </div>
              <FormDescription>
                Define products for classification. Each will be automatically numbered (1, 2, 3...).
              </FormDescription>
              {form.formState.errors.products && (
                <p className="text-sm text-red-600">{form.formState.errors.products.message}</p>
              )}
              
              <div className="space-y-4">
                {form.watch('products').map((product, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <h4 className="font-medium text-gray-900">Product #{index + 1}</h4>
                      </div>
                      {form.watch('products').length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeProduct(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    
                    <FormField
                      control={form.control}
                      name={`products.${index}.name`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Product Name <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., Credit Card"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name={`products.${index}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Product Description <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Enter detailed description for this product..."
                              className="min-h-[100px] resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Provide specific criteria and examples for this product.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => window.history.back()}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createClassifierMutation.isPending || !form.formState.isValid}
              >
                {createClassifierMutation.isPending ? 'Creating...' : 'Create Classifier'}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  )
}