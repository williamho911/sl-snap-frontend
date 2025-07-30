import React, { useState, useEffect } from 'react'
import { PaginationState } from '@tanstack/react-table'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Check, FileText, Settings, Tag, Loader2, Database, AlertCircle } from 'lucide-react'
import { useDocumentMappingsQuery, useDocumentWithClassificationSchemaQuery } from '@/api/document'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent } from '@/components/ui/card'
import { DocumentClassificationSelector } from './document-classification-selector'
import { DocumentMappingTable } from './document-mapping-table'

interface Props {
  documentId: string
}

export function DocumentSetupTabs({ documentId }: Props) {
  const navigate = useNavigate()
  const searchParams = useSearch({ strict: false }) as { tab?: string }
  
  const [activeTab, setActiveTab] = useState(() => {
    return searchParams.tab || 'classification'
  })
  
  const [isTransitioning, setIsTransitioning] = useState(false)
  
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  // Fetch document data
  const { data: documentData, isPending: isLoadingDocument } = useDocumentWithClassificationSchemaQuery(
    documentId,
    { staleTime: 0 }
  )

  // Fetch mappings data
  const { data: mappingsData, isPending: isLoadingMappings } = useDocumentMappingsQuery(documentId, {
    staleTime: 0,
  })

  // Check completion status
  const hasClassification = Boolean(documentData?.classificationSchemaId)
  const hasMappings = Boolean(mappingsData?.data && mappingsData.data.length > 0)

  // Update URL when tab changes
  useEffect(() => {
    const currentTab = searchParams.tab || 'classification'
    if (currentTab !== activeTab) {
      navigate({
        search: { ...searchParams, tab: activeTab },
        replace: true,
      })
    }
  }, [activeTab, navigate, searchParams])

  // Auto-advance to mappings tab if classification is already assigned and coming from fresh state
  useEffect(() => {
    if (hasClassification && !searchParams.tab) {
      // If no tab is specified in URL and classification exists, show mappings
      setActiveTab('mappings')
    }
  }, [hasClassification, searchParams.tab])

  const handleClassificationComplete = () => {
    setIsTransitioning(true)
    // Show transitional loading before switching tabs
    setTimeout(() => {
      setActiveTab('mappings')
      setIsTransitioning(false)
    }, 800)
  }

  const handleTabChange = (value: string) => {
    if (!isTabDisabled(value)) {
      if (value === 'mappings' && activeTab === 'classification') {
        setIsTransitioning(true)
        setTimeout(() => {
          setActiveTab(value)
          setIsTransitioning(false)
        }, 400)
      } else {
        setActiveTab(value)
      }
    }
  }

  const isTabDisabled = (tabValue: string) => {
    switch (tabValue) {
      case 'classification':
        return false // Always accessible
      case 'mappings':
        return !hasClassification // Only accessible after classification
      default:
        return false
    }
  }

  const getTabIcon = (tabValue: string, isActive: boolean, isCompleted: boolean) => {
    const iconClass = `h-4 w-4 ${isActive ? 'text-primary' : isCompleted ? 'text-green-600' : 'text-muted-foreground'}`
    
    if (isCompleted && !isActive) {
      return <Check className={iconClass} />
    }

    switch (tabValue) {
      case 'classification':
        return <Tag className={iconClass} />
      case 'mappings':
        return <Settings className={iconClass} />
      default:
        return <FileText className={iconClass} />
    }
  }

  if (isLoadingDocument) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading document setup...</p>
        </div>
      </div>
    )
  }

  // Calculate progress
  const completedSteps = [hasClassification, hasMappings].filter(Boolean).length
  const totalSteps = 2
  const progressPercentage = (completedSteps / totalSteps) * 100

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-primary-800">
          Document Setup
        </h1>
        <p className="text-muted-foreground mt-1">
          Configure classification and field mappings for document processing
        </p>
        
        {/* Progress Indicator */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Setup Progress</span>
            <span>{completedSteps} of {totalSteps} completed</span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger 
            value="classification" 
            disabled={isTabDisabled('classification')}
            className="flex items-center gap-2"
          >
            {getTabIcon('classification', activeTab === 'classification', hasClassification)}
            <span>Classification</span>
            {hasClassification && (
              <Badge variant="secondary" className="ml-1 bg-green-100 text-green-800 text-xs">
                ✓
              </Badge>
            )}
          </TabsTrigger>
          
          <TabsTrigger 
            value="mappings" 
            disabled={isTabDisabled('mappings')}
            className="flex items-center gap-2"
          >
            {getTabIcon('mappings', activeTab === 'mappings', hasMappings)}
            <span>Field Mappings</span>
            {hasMappings && (
              <Badge variant="secondary" className="ml-1 bg-green-100 text-green-800 text-xs">
                ✓
              </Badge>
            )}
            {!hasClassification && (
              <Badge variant="outline" className="ml-1 text-xs">
                Locked
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="classification" className="mt-6">
          <DocumentClassificationSelector
            documentId={documentId}
            onNext={handleClassificationComplete}
            isCompleted={hasClassification}
            showAsCard={false}
          />
        </TabsContent>

        <TabsContent value="mappings" className="mt-6">
          {isTransitioning ? (
            <Card>
              <CardContent className="py-12">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <div className="relative">
                    <Settings className="h-12 w-12 text-muted-foreground" />
                    <Loader2 className="h-6 w-6 text-primary animate-spin absolute -top-1 -right-1" />
                  </div>
                  <div className="text-center space-y-2">
                    <h3 className="text-lg font-medium text-gray-900">
                      Preparing Field Mappings
                    </h3>
                    <p className="text-muted-foreground max-w-md">
                      Setting up field mapping interface for your classified document...
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                    <span>Almost ready...</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : !hasClassification ? (
            <div className="text-center py-12 border-2 border-dashed border-muted rounded-lg">
              <Tag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Classification Required
              </h3>
              <p className="text-muted-foreground mb-4">
                Please complete the classification assignment before setting up field mappings.
              </p>
              <button
                onClick={() => setActiveTab('classification')}
                className="text-primary hover:text-primary/80 font-medium"
              >
                Go to Classification →
              </button>
            </div>
          ) : isLoadingMappings ? (
            <Card>
              <CardContent className="py-12">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <div className="relative">
                    <Database className="h-12 w-12 text-muted-foreground" />
                    <Loader2 className="h-6 w-6 text-primary animate-spin absolute -top-1 -right-1" />
                  </div>
                  <div className="text-center space-y-2">
                    <h3 className="text-lg font-medium text-gray-900">
                      Processing Document Fields
                    </h3>
                    <p className="text-muted-foreground max-w-md">
                      Analyzing document structure and preparing field mappings for classification...
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                    <span>Please wait while we process your document</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : mappingsData?.data && mappingsData.data.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <div className="text-center space-y-4">
                  <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto" />
                  <div className="space-y-2">
                    <h3 className="text-lg font-medium text-gray-900">
                      No Fields Detected
                    </h3>
                    <p className="text-muted-foreground max-w-md mx-auto">
                      We couldn't detect any fields in this document. Please check that the document contains structured data.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Classification Info Banner */}
              {documentData?.classificationSchema && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-blue-600" />
                    <span className="font-medium text-blue-900">
                      Classification: {documentData.classificationSchema.abbreviation} - {documentData.classificationSchema.name}
                    </span>
                  </div>
                  <p className="text-sm text-blue-700 mt-1">
                    {documentData.classificationSchema.definition}
                  </p>
                </div>
              )}

              {/* Mappings Table */}
              <DocumentMappingTable
                documentId={documentId}
                data={mappingsData?.data}
                totalItems={mappingsData?.totalRows || 0}
                columns={mappingsData?.columns}
                pagination={pagination}
                setPagination={setPagination}
              />
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}