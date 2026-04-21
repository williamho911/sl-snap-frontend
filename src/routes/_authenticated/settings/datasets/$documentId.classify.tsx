import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { classifierApiURL } from '@/utils/env'
import { documentService } from '@/api/dataset'
import {
  useCreateDocumentClassifierMutation,
  useClassifierDatasetsQuery,
  GET_PAGINATED_DOCUMENT_QUERY_KEY,
} from '@/api/dataset'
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
import {
  Save,
  FileText,
  Upload,
  BarChart3,
  Tag,
  Package,
  Info,
  Trash2,
  Loader2,
  Database,
  Plus,
  ChevronsUpDown,
  Check,
  Search,
  AlertTriangle,
} from 'lucide-react'
import {
  useClassifierTemplatesQuery,
  useCreateClassifierTemplateMutation,
  useDeleteClassifierTemplateMutation,
  ClassifierTemplate,
  GET_CLASSIFIER_TEMPLATES_QUERY_KEY,
} from '@/api/classifier-template'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ClassifierConfigSection } from '@/features/app/settings/classifier/components/classifier-config-section'
import { requireRoles } from '@/utils/role-guard'
import { trimConfigNames } from '@/utils/classifier-config'
import { USER_ROLES } from '@/api/user/user.types'
import { CLASSIFICATION_MODEL_DISPLAY_NAMES } from '@/api/agent/ama.types'

const sentimentSchema = z.object({
  name: z.string().min(1, 'Sentiment name is required'),
  description: z.string().min(1, 'Sentiment description is required'),
  exclusion: z.string().optional(),
})

const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  description: z.string().min(1, 'Category description is required'),
  exclusion: z.string().optional(),
})

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  description: z.string().min(1, 'Product description is required'),
  exclusion: z.string().optional(),
})

const promptConfigSchema = z.object({
  introduction: z.string().min(1, 'Introduction is required'),
  exampleInput: z.string().optional(),
  exampleOutput: z.string().optional(),
  priority: z.string().optional(),
})

const classifierFormSchema = z.object({
  datasetIdentifier: z
    .string()
    .min(1, 'Dataset Identifier is required')
    .regex(
      /^[a-zA-Z0-9 _\-\.]+$/,
      'Only letters, numbers, spaces, hyphens, underscores, and dots are allowed',
    ),
  sentiments: z
    .array(sentimentSchema)
    .min(1, 'At least one sentiment is required'),
  sentimentPromptConfig: promptConfigSchema,
  categories: z
    .array(categorySchema)
    .min(1, 'At least one category is required'),
  categoryPromptConfig: promptConfigSchema,
  products: z.array(productSchema).min(1, 'At least one product is required'),
  productPromptConfig: promptConfigSchema,
})

type ClassifierFormData = z.infer<typeof classifierFormSchema>

const getFileExtensionFromMimeType = (mimeType: string): string => {
  const mimeToExtension: Record<string, string> = {
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-excel': 'xls',
    'text/csv': 'csv',
    'application/pdf': 'pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      'docx',
    'application/msword': 'doc',
    'text/plain': 'txt',
    'application/json': 'json',
    'application/xml': 'xml',
    'text/xml': 'xml',
  }

  return mimeToExtension[mimeType] || mimeType.split('/')[1] || mimeType
}

export const Route = createFileRoute(
  '/_authenticated/settings/datasets/$documentId/classify',
)({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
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
  const data: { documentId: string; documentDetail: TDocumentListSchema } =
    Route.useLoaderData()
  const router = useRouter()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Model selection state
  const [selectedModel, setSelectedModel] = useState('cmrs-classifier')

  // Template state
  const [saveTemplateDialogOpen, setSaveTemplateDialogOpen] = useState(false)
  const [loadTemplateDialogOpen, setLoadTemplateDialogOpen] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const [templateDescription, setTemplateDescription] = useState('')
  const [useTemplateDirectly, setUseTemplateDirectly] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    null,
  )
  const [templateSearchQuery, setTemplateSearchQuery] = useState('')

  const [isCheckingName, setIsCheckingName] = useState(false)
  const [isNameTaken, setIsNameTaken] = useState(false)
  const [activeTab, setActiveTab] = useState('sentiment')
  const [loadedTemplateValues, setLoadedTemplateValues] = useState<Omit<ClassifierFormData, 'datasetIdentifier'> | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  // Append mode state
  const [appendMode, setAppendMode] = useState(false)
  const [selectedDatasetId, setSelectedDatasetId] = useState<string | null>(null)
  const [datasetSearch, setDatasetSearch] = useState('')
  const [debouncedDatasetSearch, setDebouncedDatasetSearch] = useState('')
  const [datasetComboboxOpen, setDatasetComboboxOpen] = useState(false)

  // Debounce dataset search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedDatasetSearch(datasetSearch), 300)
    return () => clearTimeout(timer)
  }, [datasetSearch])

  const { data: existingDatasets } = useClassifierDatasetsQuery(debouncedDatasetSearch, {
    enabled: appendMode,
  })

  const selectedDataset = useMemo(
    () => existingDatasets?.find(d => d.id === selectedDatasetId),
    [existingDatasets, selectedDatasetId]
  )

  const form = useForm<ClassifierFormData>({
    resolver: zodResolver(classifierFormSchema),
    mode: 'onChange',
    defaultValues: {
      datasetIdentifier: '',
      sentiments: [],
      sentimentPromptConfig: { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
      categories: [],
      categoryPromptConfig: { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
      products: [],
      productPromptConfig: { introduction: '', exampleInput: '', exampleOutput: '', priority: '' },
    },
  })

  const datasetIdentifier = form.watch('datasetIdentifier')

  useEffect(() => {
    if (appendMode) {
      setIsNameTaken(false)
      setIsCheckingName(false)
      return
    }
    if (!datasetIdentifier || !/^[a-zA-Z0-9 _\-\.]+$/.test(datasetIdentifier)) {
      setIsNameTaken(false)
      return
    }

    setIsCheckingName(true)
    setIsNameTaken(false)
    const timer = setTimeout(async () => {
      try {
        const url = classifierApiURL(
          `/classifier/v1/datasets/check-name?name=${encodeURIComponent(datasetIdentifier)}`,
        )
        const response = await fetch(url.toString())
        const data = await response.json()
        setIsNameTaken(data.exists)
      } catch {
        // Silent fail — don't block submission on network error
      } finally {
        setIsCheckingName(false)
      }
    }, 500)

    return () => {
      clearTimeout(timer)
      setIsCheckingName(false)
    }
  }, [datasetIdentifier])

  // Detect unsaved changes when form is edited after loading a template
  useEffect(() => {
    if (!loadedTemplateValues) return

    const subscription = form.watch((formValues) => {
      const current = {
        sentiments: formValues.sentiments,
        categories: formValues.categories,
        products: formValues.products,
        sentimentPromptConfig: formValues.sentimentPromptConfig,
        categoryPromptConfig: formValues.categoryPromptConfig,
        productPromptConfig: formValues.productPromptConfig,
      }
      const changed = JSON.stringify(current) !== JSON.stringify(loadedTemplateValues)
      if (changed) {
        setHasUnsavedChanges(true)
        setUseTemplateDirectly(false)
      } else {
        setHasUnsavedChanges(false)
        setUseTemplateDirectly(true)
      }
    })

    return () => subscription.unsubscribe()
  }, [loadedTemplateValues, form])

  const createClassifierMutation = useCreateDocumentClassifierMutation({
    onSuccess: (result: any) => {
      // handleAsync wraps errors in { error, data } so check for error first
      if (result?.error) {
        const status = result.error?.response?.status
        const description =
          status === 409
            ? 'Document classifier already exists for this document.'
            : result.error.message || 'Failed to create document classifier'

        toast({
          title: 'Error',
          description,
          variant: 'destructive',
        })
        return
      }

      const data_ = result?.data ?? result

      // Invalidate document list query to refresh the status
      queryClient.invalidateQueries({
        queryKey: [GET_PAGINATED_DOCUMENT_QUERY_KEY],
      })

      // Enhanced success message with task ID from backend response
      const taskId =
        data_?.taskId ||
        data_?.classificationJob?.job_id ||
        data_?.classificationJob?.task_id
      const successMessage = taskId
        ? `Classification job queued successfully! Task ID: ${taskId}`
        : 'Document classifier created and classification job has been queued!'

      toast({
        title: 'Success',
        description: successMessage,
        variant: 'default',
      })

      // Redirect to job results page
      router.navigate({
        to: `/settings/datasets/${data.documentId}/job-results`,
      })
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
  const { data: templates = [], refetch: refetchTemplates } =
    useClassifierTemplatesQuery({ includePublic: true })

  // Filter templates based on search query
  const filteredTemplates = templates.filter((template) => {
    if (!templateSearchQuery.trim()) return true
    const query = templateSearchQuery.toLowerCase()
    return (
      template.templateName.toLowerCase().includes(query) ||
      (template.description?.toLowerCase().includes(query) ?? false)
    )
  })

  const saveTemplateMutation = useCreateClassifierTemplateMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFIER_TEMPLATES_QUERY_KEY],
      })
      toast({
        title: 'Success',
        description: 'Classifier saved successfully!',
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
        description: error.message || 'Failed to save classifier',
        variant: 'destructive',
      })
    },
  })

  const deleteTemplateMutation = useDeleteClassifierTemplateMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [GET_CLASSIFIER_TEMPLATES_QUERY_KEY],
      })
      toast({
        title: 'Success',
        description: 'Classifier deleted successfully!',
        variant: 'default',
      })
      refetchTemplates()
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete classifier',
        variant: 'destructive',
      })
    },
  })

  // Template functions
  const saveAsTemplate = async () => {
    if (!templateName.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a classifier name',
        variant: 'destructive',
      })
      return
    }

    const formValues = form.getValues()
    await saveTemplateMutation.mutateAsync({
      templateName: templateName.trim(),
      description: templateDescription.trim() || undefined,
      sentimentConfig: trimConfigNames(formValues.sentiments),
      categoryConfig: trimConfigNames(formValues.categories),
      productConfig: trimConfigNames(formValues.products),
      sentimentPromptConfig: formValues.sentimentPromptConfig,
      categoryPromptConfig: formValues.categoryPromptConfig,
      productPromptConfig: formValues.productPromptConfig,
      isPublic: false,
    })
  }

  const loadTemplate = (template: ClassifierTemplate) => {
    const sentimentConfig = trimConfigNames(template.sentimentConfig)
    const categoryConfig = trimConfigNames(template.categoryConfig)
    const productConfig = trimConfigNames(template.productConfig)
    form.setValue('sentiments', sentimentConfig, {
      shouldValidate: true,
    })
    form.setValue('categories', categoryConfig, {
      shouldValidate: true,
    })
    form.setValue('products', productConfig, { shouldValidate: true })
    form.setValue('sentimentPromptConfig', template.sentimentPromptConfig || { introduction: '', exampleInput: '', exampleOutput: '', priority: '' }, {
      shouldValidate: true,
    })
    form.setValue('categoryPromptConfig', template.categoryPromptConfig || { introduction: '', exampleInput: '', exampleOutput: '', priority: '' }, {
      shouldValidate: true,
    })
    form.setValue('productPromptConfig', template.productPromptConfig || { introduction: '', exampleInput: '', exampleOutput: '', priority: '' }, {
      shouldValidate: true,
    })

    const toFormPromptConfig = (config: typeof template.sentimentPromptConfig) => ({
      introduction: config?.introduction ?? '',
      exampleInput: config?.exampleInput ?? '',
      exampleOutput: config?.exampleOutput ?? '',
      priority: config?.priority ?? '',
    })
    setLoadedTemplateValues({
      sentiments: sentimentConfig,
      categories: categoryConfig,
      products: productConfig,
      sentimentPromptConfig: toFormPromptConfig(template.sentimentPromptConfig),
      categoryPromptConfig: toFormPromptConfig(template.categoryPromptConfig),
      productPromptConfig: toFormPromptConfig(template.productPromptConfig),
    })
    setHasUnsavedChanges(false)

    toast({
      title: 'Success',
      description: `Classifier "${template.templateName}" loaded for editing!`,
      variant: 'default',
    })

    setLoadTemplateDialogOpen(false)
    setUseTemplateDirectly(true)
    setSelectedTemplateId(template.id)
  }

  const useTemplateDirectlyHandler = (template: ClassifierTemplate) => {
    setSelectedTemplateId(template.id)
    setUseTemplateDirectly(true)

    toast({
      title: 'Classifier Selected',
      description: `Classifier "${template.templateName}" will be used directly for classification!`,
      variant: 'default',
    })

    setLoadTemplateDialogOpen(false)
  }

  const deleteTemplate = async (templateId: string) => {
    if (window.confirm('Are you sure you want to delete this classifier?')) {
      await deleteTemplateMutation.mutateAsync(templateId)
    }
  }

  const buildSentimentPrompt = (
    sentiments: { name: string; description: string; exclusion?: string }[],
  ) => {
    const promptConfig = form.getValues('sentimentPromptConfig')

    const labelDefinitions = sentiments
      .map(
        (sent) =>
          `<${sent.name} Sentiment Definition>\n${sent.description}\n</${sent.name} Sentiment Definition>`,
      )
      .join('\n\n')

    const exclusions = sentiments
      .filter((item) => item.exclusion?.trim())
      .map((item) => `- ${item.name}: ${item.exclusion!.trim()}`)
      .join('\n')

    const negativePromptSection = exclusions
      ? `\n<Negative Prompt>\n${exclusions}\n</Negative Prompt>\n`
      : ''

    const introSection = promptConfig.introduction?.trim()
      ? `<Introduction>\n${promptConfig.introduction.trim()}\n</Introduction>\n\n`
      : ''

    const exampleInputSection = promptConfig.exampleInput?.trim()
      ? `\n<Example Input>\n${promptConfig.exampleInput.trim()}\n</Example Input>\n`
      : ''

    const exampleOutputSection = promptConfig.exampleOutput?.trim()
      ? `\n<Example Output>\n${promptConfig.exampleOutput.trim()}\n</Example Output>\n`
      : ''

    const priorityLine = promptConfig.priority?.trim() ? `\n${promptConfig.priority.trim()}` : ''

    return `${introSection}${labelDefinitions}
${negativePromptSection}${exampleInputSection}${exampleOutputSection}
<Formatted JSON Output>
Return a JSON list with the following fields:
- uid: Unique identifier
- sentiment_scores: A dictionary with keys for each sentiment above, each mapped to a score between 0 and 1 (1 = 100% confidence)
- main_sentiment: The sentiment with the highest score

Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown.
</Formatted JSON Output>

<Closing Instruction>
Using the classification framework outlined above, please analyze each entry in the input table.${priorityLine}
</Closing Instruction>`
  }

  const buildCategoryPrompt = (
    categories: { name: string; description: string; exclusion?: string }[],
  ) => {
    const promptConfig = form.getValues('categoryPromptConfig')

    const labelDefinitions = categories
      .map(
        (cat) =>
          `<${cat.name} Category Definition>\n${cat.description}\n</${cat.name} Category Definition>`,
      )
      .join('\n\n')

    const exclusions = categories
      .filter((item) => item.exclusion?.trim())
      .map((item) => `- ${item.name}: ${item.exclusion!.trim()}`)
      .join('\n')

    const negativePromptSection = exclusions
      ? `\n<Negative Prompt>\n${exclusions}\n</Negative Prompt>\n`
      : ''

    const introSection = promptConfig.introduction?.trim()
      ? `<Introduction>\n${promptConfig.introduction.trim()}\n</Introduction>\n\n`
      : ''

    const exampleInputSection = promptConfig.exampleInput?.trim()
      ? `\n<Example Input>\n${promptConfig.exampleInput.trim()}\n</Example Input>\n`
      : ''

    const exampleOutputSection = promptConfig.exampleOutput?.trim()
      ? `\n<Example Output>\n${promptConfig.exampleOutput.trim()}\n</Example Output>\n`
      : ''

    const priorityLine = promptConfig.priority?.trim() ? `\n${promptConfig.priority.trim()}` : ''

    return `${introSection}${labelDefinitions}
${negativePromptSection}${exampleInputSection}${exampleOutputSection}
<Formatted JSON Output>
Return a JSON list with the following fields:
- uid: Unique identifier
- category_id: The 1-based index of the matched category
- category_name: The name of the matched category

Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown.
</Formatted JSON Output>

<Closing Instruction>
Using the classification framework outlined above, please analyze each entry in the input table.${priorityLine}
</Closing Instruction>`
  }

  const buildProductPrompt = (
    products: { name: string; description: string; exclusion?: string }[],
  ) => {
    const promptConfig = form.getValues('productPromptConfig')

    const labelDefinitions = products
      .map(
        (prod) =>
          `<${prod.name} Product Definition>\n${prod.description}\n</${prod.name} Product Definition>`,
      )
      .join('\n\n')

    const exclusions = products
      .filter((item) => item.exclusion?.trim())
      .map((item) => `- ${item.name}: ${item.exclusion!.trim()}`)
      .join('\n')

    const negativePromptSection = exclusions
      ? `\n<Negative Prompt>\n${exclusions}\n</Negative Prompt>\n`
      : ''

    const introSection = promptConfig.introduction?.trim()
      ? `<Introduction>\n${promptConfig.introduction.trim()}\n</Introduction>\n\n`
      : ''

    const exampleInputSection = promptConfig.exampleInput?.trim()
      ? `\n<Example Input>\n${promptConfig.exampleInput.trim()}\n</Example Input>\n`
      : ''

    const exampleOutputSection = promptConfig.exampleOutput?.trim()
      ? `\n<Example Output>\n${promptConfig.exampleOutput.trim()}\n</Example Output>\n`
      : ''

    const priorityLine = promptConfig.priority?.trim() ? `\n${promptConfig.priority.trim()}` : ''

    return `${introSection}${labelDefinitions}
${negativePromptSection}${exampleInputSection}${exampleOutputSection}
<Formatted JSON Output>
Return a JSON list with the following fields:
- uid: Unique identifier
- product_id: The 1-based index of the matched product
- product_name: The name of the matched product

IMPORTANT: Return ONLY uid, product_id, and product_name. Do not include any relevance scores or additional fields.
Reply with a valid JSON list and no "\`\`\`json \`\`\`" markdown.
</Formatted JSON Output>

<Closing Instruction>
Using the classification framework outlined above, please analyze each entry in the input table.${priorityLine}
</Closing Instruction>`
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

  const handleSubmit = async (values: ClassifierFormData) => {
    let classifierPayload: {
      documentId: string
      datasetIdentifier: string
      targetDatasetId?: string
      templateId?: string
      sentimentPrompt?: string
      categoryPrompt?: string
      productPrompt?: string
      llmModel?: string
    }

    if (appendMode && selectedDatasetId && selectedDataset) {
      // APPEND MODE — backend inherits prompts/template from original dataset
      classifierPayload = {
        documentId: data.documentId,
        datasetIdentifier: selectedDataset.name,
        targetDatasetId: selectedDatasetId,
      }
    } else if (useTemplateDirectly && selectedTemplateId) {
      classifierPayload = {
        documentId: data.documentId,
        datasetIdentifier: values.datasetIdentifier,
        templateId: selectedTemplateId,
        llmModel: selectedModel,
      }
    } else {
      const sentimentPrompt = buildSentimentPrompt(
        trimConfigNames(values.sentiments),
      )
      const categoryPrompt = buildCategoryPrompt(
        trimConfigNames(values.categories),
      )
      const productPrompt = buildProductPrompt(trimConfigNames(values.products))

      classifierPayload = {
        documentId: data.documentId,
        datasetIdentifier: values.datasetIdentifier,
        sentimentPrompt: sentimentPrompt,
        categoryPrompt: categoryPrompt,
        productPrompt: productPrompt,
        llmModel: selectedModel,
      }
    }

    createClassifierMutation.mutate(classifierPayload)
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="container mx-auto py-8 space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-primary-800">
          Add Classifier
        </h1>

        {/* Document Info */}
        <div>
          <div className="flex items-center space-x-4">
            <div>
              <span className="text-sm font-medium text-gray-700">
                Document Name:
              </span>
              <span className="ml-2 text-sm text-gray-900 font-bold">
                {data.documentDetail.name}
              </span>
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

        <Form {...form}>
          <form
            onSubmit={(e) => {
              if (appendMode) {
                e.preventDefault()
                if (selectedDatasetId && selectedDataset) {
                  handleSubmit(form.getValues())
                } else {
                  toast({ title: 'Please select a dataset to append to.', variant: 'destructive' })
                }
              } else {
                form.handleSubmit(handleSubmit, handleInvalidSubmit)(e)
              }
            }}
            className="space-y-6"
          >
            {/* Block 1: Classification Setup Card */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <CardTitle className="text-lg">
                  {appendMode ? 'Append to Dataset' : 'Classification Setup'}
                </CardTitle>
                <div className="flex gap-2">
                  {appendMode ? null : (<>
                  <Dialog
                    open={loadTemplateDialogOpen}
                    onOpenChange={(open) => {
                      setLoadTemplateDialogOpen(open)
                      if (!open) setTemplateSearchQuery('') // Clear search when closing
                    }}
                  >
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        Load Classifier
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px] max-h-[75vh] overflow-hidden flex flex-col">
                      <DialogHeader className="pb-3">
                        <DialogTitle className="text-lg font-semibold flex items-center gap-2">
                          <FileText className="w-4 h-4 text-primary-600" />
                          Load Classifier
                        </DialogTitle>
                        <DialogDescription className="text-xs text-gray-600">
                          Choose a saved classifier to load its configuration.
                        </DialogDescription>
                      </DialogHeader>

                      {/* Search Input */}
                      {templates.length > 0 && (
                        <div className="relative mb-3">
                          <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                          <Input
                            placeholder="Search classifiers..."
                            value={templateSearchQuery}
                            onChange={(e) => setTemplateSearchQuery(e.target.value)}
                            className="pl-8 pr-3 h-9 text-sm"
                          />
                        </div>
                      )}

                      <div className="flex-1 overflow-y-auto py-2 pr-1 min-h-[300px]">
                        {templates.length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-full text-center">
                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                              <FileText className="w-6 h-6 text-gray-400" />
                            </div>
                            <h3 className="text-sm font-medium text-gray-900 mb-1">
                              No classifiers found
                            </h3>
                            <p className="text-xs text-gray-500 max-w-sm">
                              Create your first classifier by configuring classifications
                              and saving them.
                            </p>
                          </div>
                        ) : filteredTemplates.length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-full text-center">
                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                              <Search className="w-6 h-6 text-gray-400" />
                            </div>
                            <h3 className="text-sm font-medium text-gray-900 mb-1">
                              No classifiers match your search
                            </h3>
                            <p className="text-xs text-gray-500 max-w-sm">
                              Try adjusting your search query.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {filteredTemplates.map((template) => (
                              <div
                                key={template.id}
                                className="group relative bg-white border border-gray-200 rounded-lg p-3 hover:border-primary-300 hover:shadow-sm transition-all duration-200"
                              >
                                {/* Header with template name and action buttons */}
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex-1 min-w-0 pr-3">
                                    <h4 className="font-medium text-sm text-gray-900 truncate">
                                      {template.templateName}
                                    </h4>
                                    {template.description && (
                                      <div className="flex items-start gap-1 mt-0.5">
                                        <Info className="w-3 h-3 text-gray-400 mt-0.5 flex-shrink-0" />
                                        <p className="text-xs text-gray-600 line-clamp-1">
                                          {template.description}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex gap-1.5 flex-shrink-0">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => loadTemplate(template)}
                                      disabled={saveTemplateMutation.isPending}
                                      className="h-7 text-xs px-2"
                                    >
                                      Load
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => deleteTemplate(template.id)}
                                      disabled={deleteTemplateMutation.isPending}
                                      className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                  </div>
                                </div>

                                {/* Configuration counts with icons */}
                                <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
                                  <div className="flex items-center gap-1 text-xs">
                                    <div className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center">
                                      <BarChart3 className="w-3 h-3 text-gray-600" />
                                    </div>
                                    <span className="font-medium text-gray-900">
                                      {template.sentimentConfig.length}
                                    </span>
                                    <span className="text-gray-500">Sentiments</span>
                                  </div>
                                  <div className="flex items-center gap-1 text-xs">
                                    <div className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center">
                                      <Tag className="w-3 h-3 text-gray-600" />
                                    </div>
                                    <span className="font-medium text-gray-900">
                                      {template.categoryConfig.length}
                                    </span>
                                    <span className="text-gray-500">Categories</span>
                                  </div>
                                  <div className="flex items-center gap-1 text-xs">
                                    <div className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center">
                                      <Package className="w-3 h-3 text-gray-600" />
                                    </div>
                                    <span className="font-medium text-gray-900">
                                      {template.productConfig.length}
                                    </span>
                                    <span className="text-gray-500">Products</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Dialog
                    open={saveTemplateDialogOpen}
                    onOpenChange={setSaveTemplateDialogOpen}
                  >
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        Save as Classifier
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[400px]">
                      <DialogHeader>
                        <DialogTitle>Save Classifier</DialogTitle>
                        <DialogDescription>
                          Save the current classifier configuration as a reusable
                          classifier.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                          <label
                            htmlFor="templateName"
                            className="text-sm font-medium"
                          >
                            Classifier Name <span className="text-red-500">*</span>
                          </label>
                          <Input
                            id="templateName"
                            placeholder="e.g., Banking Customer Feedback"
                            value={templateName}
                            onChange={(e) => setTemplateName(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label
                            htmlFor="templateDescription"
                            className="text-sm font-medium"
                          >
                            Description (Optional)
                          </label>
                          <Textarea
                            id="templateDescription"
                            placeholder="Describe what this classifier is used for..."
                            value={templateDescription}
                            onChange={(e) => setTemplateDescription(e.target.value)}
                            className="resize-y min-h-[10.5rem]"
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
                          disabled={
                            !templateName.trim() || saveTemplateMutation.isPending
                          }
                        >
                          {saveTemplateMutation.isPending
                            ? 'Saving...'
                            : 'Save Classifier'}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  </>)}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Dataset Mode Toggle */}
                <div className="space-y-3">
                  <FormLabel>Dataset Mode</FormLabel>
                  <RadioGroup
                    value={appendMode ? 'append' : 'create'}
                    onValueChange={(value) => {
                      const isAppend = value === 'append'
                      setAppendMode(isAppend)
                      if (!isAppend) {
                        setSelectedDatasetId(null)
                        setDatasetSearch('')
                      }
                    }}
                    className="flex gap-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="create" id="mode-create" />
                      <Label htmlFor="mode-create" className="flex items-center gap-1.5 cursor-pointer">
                        <Plus className="w-4 h-4" />
                        Create new dataset
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="append" id="mode-append" />
                      <Label htmlFor="mode-append" className="flex items-center gap-1.5 cursor-pointer">
                        <Database className="w-4 h-4" />
                        Append to existing dataset
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {appendMode ? (
                  /* Append mode — dataset combobox */
                  <div className="space-y-3">
                    <FormLabel>
                      Select Dataset <span className="text-red-500">*</span>
                    </FormLabel>
                    <Popover open={datasetComboboxOpen} onOpenChange={setDatasetComboboxOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={datasetComboboxOpen}
                          className="w-full justify-between font-normal"
                        >
                          {selectedDataset ? (
                            <span className="flex items-center gap-2">
                              <Database className="w-4 h-4 text-muted-foreground" />
                              {selectedDataset.name}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Select a dataset...</span>
                          )}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                        <Command shouldFilter={false}>
                          <CommandInput
                            placeholder="Search datasets..."
                            value={datasetSearch}
                            onValueChange={setDatasetSearch}
                          />
                          <CommandList>
                            <CommandEmpty>
                              {datasetSearch ? 'No datasets found.' : 'No datasets available.'}
                            </CommandEmpty>
                            <CommandGroup>
                              {existingDatasets?.map((ds) => (
                                <CommandItem
                                  key={ds.id}
                                  value={ds.id}
                                  onSelect={() => {
                                    setSelectedDatasetId(ds.id === selectedDatasetId ? null : ds.id)
                                    setDatasetComboboxOpen(false)
                                    setDatasetSearch('')
                                  }}
                                >
                                  <Check
                                    className={`mr-2 h-4 w-4 ${
                                      selectedDatasetId === ds.id ? 'opacity-100' : 'opacity-0'
                                    }`}
                                  />
                                  <Database className="mr-2 h-4 w-4 text-muted-foreground" />
                                  {ds.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {selectedDataset && (
                      <div className="rounded-md bg-blue-50 border border-blue-200 p-3">
                        <p className="text-sm text-blue-800">
                          <Info className="w-4 h-4 inline mr-1.5" />
                          New records will be appended to <strong>{selectedDataset.name}</strong>.
                          Classification will use the same template and prompts as the original dataset.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Create mode — dataset identifier + LLM model */
                  <div className="grid gap-4 grid-cols-2">
                    <FormField
                      control={form.control}
                      name="datasetIdentifier"
                      render={({ field }) => (
                        <FormItem className="space-y-1">
                          <FormLabel>
                            Dataset Identifier <span className="text-red-500">*</span>
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input placeholder="Enter dataset identifier" {...field} />
                              {isCheckingName && (
                                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                  <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                                </div>
                              )}
                            </div>
                          </FormControl>
                          <FormDescription>
                            Must be unique. This name identifies the dataset in the system.
                          </FormDescription>
                          <FormMessage />
                          {isNameTaken && (
                            <p className="text-sm font-medium text-destructive">
                              This dataset name already exists. Please choose a unique name.
                            </p>
                          )}
                        </FormItem>
                      )}
                    />

                    <div className="space-y-1">
                      <FormLabel>LLM Model</FormLabel>
                      <Select value={selectedModel} onValueChange={setSelectedModel}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select model" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(CLASSIFICATION_MODEL_DISPLAY_NAMES).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-sm text-muted-foreground">
                        Select the AI model to use for classification.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Unsaved changes warning */}
            {!appendMode && hasUnsavedChanges && (
              <Alert className="border-amber-200 bg-amber-50 text-amber-800">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription>
                  You have unsaved changes to the loaded classifier. These changes will be used for classification but won't be saved to the classifier template. Use <strong>Save as Classifier</strong> to preserve your changes.
                </AlertDescription>
              </Alert>
            )}

            {/* Block 2: Classification Type Tabs — hidden in append mode */}
            {!appendMode && <Tabs value={activeTab} onValueChange={setActiveTab}>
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
              <TabsContent value="sentiment" className="space-y-4 mt-4">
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
                    <FormField
                      control={form.control}
                      name="sentimentPromptConfig.introduction"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Introduction <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., You are a sentiment analyst. Analyze each record for emotional tone and intensity."
                              className="resize-y min-h-[10.5rem]"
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
                        name="sentimentPromptConfig.exampleInput"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Example Input (Optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder='e.g., "uid_001", "Great service!", "positive", "I love the new app", "John", "2025-01-01", "c001", "US", "Acme"'
                                className="resize-y min-h-[10.5rem]"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="sentimentPromptConfig.exampleOutput"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Example Classification (Optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="e.g., uid_001 should be classified as Positive because the comment expresses satisfaction."
                                className="resize-y min-h-[10.5rem]"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="sentimentPromptConfig.priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority Instruction (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., Focus on detecting negative sentiment first, then classify the rest."
                              className="resize-y min-h-[10.5rem]"
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                </div>
              </TabsContent>

              {/* Category Tab */}
              <TabsContent value="category" className="space-y-4 mt-4">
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
                    <FormField
                      control={form.control}
                      name="categoryPromptConfig.introduction"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Introduction <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., You are a topic classifier. Choose the most relevant category for each record."
                              className="resize-y min-h-[10.5rem]"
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
                        name="categoryPromptConfig.exampleInput"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Example Input (Optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder='e.g., "uid_002", "App crashed again", "negative", "The mobile app keeps freezing", "Jane", "2025-02-15", "c002", "TH", "Acme"'
                                className="resize-y min-h-[10.5rem]"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="categoryPromptConfig.exampleOutput"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Example Classification (Optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="e.g., uid_002 belongs to Technical Issues because the user reports an app crash."
                                className="resize-y min-h-[10.5rem]"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="categoryPromptConfig.priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority Instruction (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., Prioritize product-related categories over general feedback."
                              className="resize-y min-h-[10.5rem]"
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                </div>
              </TabsContent>

              {/* Product Tab */}
              <TabsContent value="product" className="space-y-4 mt-4">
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
                    <FormField
                      control={form.control}
                      name="productPromptConfig.introduction"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Introduction <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., You are a product classifier. Identify which product or service each record relates to."
                              className="resize-y min-h-[10.5rem]"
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
                        name="productPromptConfig.exampleInput"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Example Input (Optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder='e.g., "uid_003", "Love the rewards", "positive", "Credit card cashback is amazing", "Bob", "2025-03-01", "c003", "US", "Acme"'
                                className="resize-y min-h-[10.5rem]"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="productPromptConfig.exampleOutput"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Example Classification (Optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="e.g., uid_003 relates to Credit Card because the user discusses cashback rewards."
                                className="resize-y min-h-[10.5rem]"
                                {...field}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="productPromptConfig.priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority Instruction (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., Focus on identifying the primary product even when multiple are mentioned."
                              className="resize-y min-h-[10.5rem]"
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                </div>
              </TabsContent>
            </Tabs>}

            {/* Submit buttons */}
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
                disabled={
                  createClassifierMutation.isPending ||
                  (appendMode ? !selectedDatasetId : (!form.formState.isValid || isCheckingName || isNameTaken))
                }
              >
                {createClassifierMutation.isPending
                  ? 'Submitting...'
                  : 'Submit'}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  )
}
