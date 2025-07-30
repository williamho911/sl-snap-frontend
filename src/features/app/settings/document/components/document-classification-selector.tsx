import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, FileText, Tag } from 'lucide-react'
import { useClassificationSchemaTreeQuery } from '@/api/classification-schema'
import { 
  useDocumentWithClassificationSchemaQuery,
  useUpdateDocumentClassificationSchemaMutation,
  GET_DOCUMENT_WITH_CLASSIFICATION_QUERY_KEY 
} from '@/api/document'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from '@/hooks/use-toast'

const formSchema = z.object({
  classificationSchemaId: z.string().min(1, { message: 'Please select a classification schema.' }),
})

type FormData = z.infer<typeof formSchema>

interface Props {
  documentId: string
  onNext: () => void
  isCompleted?: boolean
  showAsCard?: boolean
}

export function DocumentClassificationSelector({ documentId, onNext, isCompleted = false, showAsCard = true }: Props) {
  const [isExpanded, setIsExpanded] = useState(!isCompleted)
  const queryClient = useQueryClient()

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      classificationSchemaId: '',
    },
  })

  // Fetch classification schemas
  const { data: treeData, isPending: isLoadingSchemas } = useClassificationSchemaTreeQuery({
    staleTime: 30000,
  })

  // Fetch document with current classification
  const { data: documentData, isPending: isLoadingDocument } = useDocumentWithClassificationSchemaQuery(
    documentId,
    { staleTime: 0 }
  )

  // Update mutation
  const updateMutation = useUpdateDocumentClassificationSchemaMutation({
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Classification schema assigned successfully. Preparing field mappings...',
      })
      queryClient.invalidateQueries({
        queryKey: [GET_DOCUMENT_WITH_CLASSIFICATION_QUERY_KEY, documentId],
      })
      // Small delay to show success message before transitioning
      setTimeout(() => {
        onNext()
      }, 500)
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to assign classification schema: ${error.message}`,
        variant: 'destructive',
      })
    },
  })

  // Set current value when document data loads
  useEffect(() => {
    if (documentData?.classificationSchemaId) {
      form.setValue('classificationSchemaId', documentData.classificationSchemaId)
    }
  }, [documentData, form])

  const onSubmit = async (data: FormData) => {
    await updateMutation.mutateAsync({
      documentId,
      classificationSchemaId: data.classificationSchemaId,
    })
  }

  const currentSchema = documentData?.classificationSchema

  // Flatten tree data for select options
  const flattenedSchemas = React.useMemo(() => {
    if (!treeData?.roots) return []
    
    const flatten = (nodes: any[], level = 0): any[] => {
      return nodes.reduce((acc, node) => {
        acc.push({ ...node, level })
        if (node.children?.length > 0) {
          acc.push(...flatten(node.children, level + 1))
        }
        return acc
      }, [])
    }
    
    return flatten(treeData.roots)
  }, [treeData])

  if (isLoadingDocument || isLoadingSchemas) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            Classification Schema Assignment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const content = (
    <div className="space-y-6">
      {currentSchema && (
        <Alert>
          <FileText className="h-4 w-4" />
          <AlertDescription>
            Current Classification: <strong>{currentSchema.abbreviation} - {currentSchema.name}</strong>
            <br />
            <span className="text-sm text-muted-foreground">{currentSchema.definition}</span>
          </AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="classificationSchemaId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Classification Schema</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a classification schema" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {flattenedSchemas.map((schema) => (
                      <SelectItem key={schema.id} value={schema.id}>
                        <div className="flex items-center gap-2">
                          <span style={{ paddingLeft: `${schema.level * 16}px` }}>
                            <Badge variant="outline" className="text-xs mr-2">
                              {schema.abbreviation}
                            </Badge>
                            {schema.name}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  This classification will be used by the Advanced RAG system to process and categorize the document content.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex gap-2">
            <Button 
              type="submit" 
              disabled={updateMutation.isPending}
              className="flex-1"
            >
              {updateMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Assigning...</span>
                </div>
              ) : (isCompleted ? 'Update Classification' : 'Assign Classification & Continue')}
            </Button>
            {isCompleted && showAsCard && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={onNext}
              >
                Continue to Field Mappings
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  )

  if (!showAsCard) {
    return content
  }

  return (
    <Card>
      <CardHeader 
        className="cursor-pointer" 
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            Classification Schema Assignment
            {currentSchema && (
              <Badge variant="outline" className="ml-2">
                {currentSchema.abbreviation} - {currentSchema.name}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isCompleted && (
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Completed
              </Badge>
            )}
            <ChevronRight className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
          </div>
        </CardTitle>
        <CardDescription>
          Select a classification schema to categorize this document for Advanced RAG processing.
        </CardDescription>
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-6">
          {content}
        </CardContent>
      )}
    </Card>
  )
}