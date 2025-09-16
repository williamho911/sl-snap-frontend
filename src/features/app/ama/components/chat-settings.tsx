import React from 'react'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAmaResponseFormatsQuery } from '@/api/ama'
import { useClassificationSchemaTreeQuery } from '@/api/classification-schema'
import { AmaModelProvider, AmaResponseFormat } from '@/api/ama/ama.types'

interface ChatSettingsProps {
  settings: {
    model: AmaModelProvider
    responseFormat: AmaResponseFormat
    classificationSchemaIds: string[]
    documentIds: string[]
  }
  onSettingsChange: (settings: any) => void
}

export function ChatSettings({ settings, onSettingsChange }: ChatSettingsProps) {
  // Use hardcoded model options instead of API call
  const modelsData = {
    data: [
      { value: AmaModelProvider.GEMINI25PRO, label: 'Gemini 2.5 Pro' },
      { value: AmaModelProvider.GEMINI25FLASH, label: 'Gemini 2.5 Flash' },
      { value: AmaModelProvider.GPT5, label: 'GPT-5' },
      { value: AmaModelProvider.GPT5MINI, label: 'GPT-5 Mini' },
      { value: AmaModelProvider.GPT5NANO, label: 'GPT-5 Nano' }
    ]
  }
  const modelsLoading = false
  
  const { data: formatsData, isLoading: formatsLoading } = useAmaResponseFormatsQuery()
  const { data: classificationData, isLoading: classificationLoading } = useClassificationSchemaTreeQuery()

  const updateSetting = (key: string, value: any) => {
    onSettingsChange({
      ...settings,
      [key]: value
    })
  }

  const addClassificationSchema = (schemaId: string) => {
    if (!settings.classificationSchemaIds.includes(schemaId)) {
      updateSetting('classificationSchemaIds', [...settings.classificationSchemaIds, schemaId])
    }
  }

  const removeClassificationSchema = (schemaId: string) => {
    updateSetting('classificationSchemaIds', settings.classificationSchemaIds.filter(id => id !== schemaId))
  }

  const flattenClassificationSchemas = (nodes: any[], level = 0): any[] => {
    if (!nodes) return []
    
    return nodes.reduce((acc, node) => {
      acc.push({ ...node, level })
      if (node.children?.length > 0) {
        acc.push(...flattenClassificationSchemas(node.children, level + 1))
      }
      return acc
    }, [])
  }

  const flattenedSchemas = flattenClassificationSchemas(classificationData?.roots || [])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Chat Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Model Selection */}
          <div className="space-y-2">
            <Label htmlFor="model">AI Model</Label>
            <Select
              value={settings.model}
              onValueChange={(value) => updateSetting('model', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select AI model" />
              </SelectTrigger>
              <SelectContent>
                {modelsLoading ? (
                  <SelectItem value="loading" disabled>Loading models...</SelectItem>
                ) : (
                  modelsData?.models?.map((model) => (
                    <SelectItem key={model} value={model}>
                      {model.replace('gemini-', '').replace('-preview-03-25', '')}
                    </SelectItem>
                  )) || [
                    <SelectItem key={AmaModelProvider.GEMINI} value={AmaModelProvider.GEMINI}>
                      Gemini 2.5 Pro
                    </SelectItem>,
                    <SelectItem key={AmaModelProvider.OPENAI} value={AmaModelProvider.OPENAI}>
                      OpenAI o3-mini
                    </SelectItem>
                  ]
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Response Format */}
          <div className="space-y-2">
            <Label htmlFor="responseFormat">Response Format</Label>
            <Select
              value={settings.responseFormat}
              onValueChange={(value) => updateSetting('responseFormat', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select response format" />
              </SelectTrigger>
              <SelectContent>
                {formatsLoading ? (
                  <SelectItem value="loading" disabled>Loading formats...</SelectItem>
                ) : (
                  formatsData?.formats?.map((format) => (
                    <SelectItem key={format} value={format}>
                      {format}
                    </SelectItem>
                  )) || [
                    <SelectItem key={AmaResponseFormat.JSON} value={AmaResponseFormat.JSON}>
                      JSON
                    </SelectItem>,
                    <SelectItem key={AmaResponseFormat.TEXT} value={AmaResponseFormat.TEXT}>
                      Text
                    </SelectItem>
                  ]
                )}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Classification Schema Context */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Classification Context</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Add Classification Schema</Label>
            <Select onValueChange={addClassificationSchema}>
              <SelectTrigger>
                <SelectValue placeholder="Select classification schema" />
              </SelectTrigger>
              <SelectContent>
                {classificationLoading ? (
                  <SelectItem value="loading" disabled>Loading schemas...</SelectItem>
                ) : (
                  flattenedSchemas.map((schema) => (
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
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Selected Classification Schemas */}
          {settings.classificationSchemaIds.length > 0 && (
            <div className="space-y-2">
              <Label>Selected Classifications</Label>
              <div className="flex flex-wrap gap-2">
                {settings.classificationSchemaIds.map((schemaId) => {
                  const schema = flattenedSchemas.find(s => s.id === schemaId)
                  return (
                    <Badge
                      key={schemaId}
                      variant="secondary"
                      className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => removeClassificationSchema(schemaId)}
                    >
                      {schema ? `${schema.abbreviation} - ${schema.name}` : schemaId}
                      <span className="ml-1">×</span>
                    </Badge>
                  )
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}