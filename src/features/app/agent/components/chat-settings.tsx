import React from 'react'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { useAmaResponseFormatsQuery } from '@/api/agent'
import { useClassificationSchemaTreeQuery } from '@/api/classification-schema'
import { AmaModelProvider, AmaResponseFormat, MODEL_ALIASES, MAX_WORKER_OPTIONS, ANSWER_STYLE_OPTIONS } from '@/api/agent/ama.types'

interface ChatSettingsProps {
  settings: {
    model: AmaModelProvider
    responseFormat: AmaResponseFormat
    classificationSchemaIds: string[]
    documentIds: string[]
    answerStyles: string[]
    maxWorkersKey: string
    enableDynamicThinking: boolean
  }
  onSettingsChange: (settings: any) => void
}

export function ChatSettings({ settings, onSettingsChange }: ChatSettingsProps) {
  // Use hardcoded model options with aliases (matching cmrs-poc)
  const modelsData = {
    data: [
      { value: AmaModelProvider.CMRS_CLASSIFIER, label: MODEL_ALIASES['cmrs-classifier'] },
      { value: AmaModelProvider.AUTO_ROUTING, label: MODEL_ALIASES['Auto Routing'] },
      // { value: AmaModelProvider.GEMINI3PROPREVIEW, label: MODEL_ALIASES['gemini-3-pro-preview'] },
      // { value: AmaModelProvider.GEMINI25PRO, label: MODEL_ALIASES['gemini-2.5-pro'] },
      { value: AmaModelProvider.GEMINI3FLASH, label: MODEL_ALIASES['gemini-3-flash-preview'] },
      { value: AmaModelProvider.GEMINI25FLASH, label: MODEL_ALIASES['gemini-2.5-flash'] },
      { value: AmaModelProvider.GEMINI25FLASHLITE, label: MODEL_ALIASES['gemini-2.5-flash-lite'] },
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

  const toggleAnswerStyle = (style: string) => {
    const currentStyles = settings.answerStyles || ['CMRS Guidelines']
    if (currentStyles.includes(style)) {
      // Don't allow removing if it's the last one
      if (currentStyles.length > 1) {
        updateSetting('answerStyles', currentStyles.filter(s => s !== style))
      }
    } else {
      updateSetting('answerStyles', [...currentStyles, style])
    }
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
                  modelsData?.data?.map((model) => (
                    <SelectItem key={model.value} value={model.value}>
                      {model.label}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Dynamic Thinking Checkbox */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="dynamicThinking"
              checked={settings.enableDynamicThinking ?? true}
              onCheckedChange={(checked) => updateSetting('enableDynamicThinking', checked)}
            />
            <Label htmlFor="dynamicThinking" className="text-sm font-normal cursor-pointer">
              Dynamic Thinking
            </Label>
            <span className="text-xs text-muted-foreground">
              (Let model adjust thinking budget based on complexity)
            </span>
          </div>

          {/* Answer Style Selection */}
          <div className="space-y-2">
            <Label>Answer Style</Label>
            <div className="flex flex-wrap gap-2">
              {ANSWER_STYLE_OPTIONS.map((style) => (
                <Badge
                  key={style}
                  variant={(settings.answerStyles || ['CMRS Guidelines']).includes(style) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => toggleAnswerStyle(style)}
                >
                  {style}
                </Badge>
              ))}
            </div>
          </div>

          {/* Max Workers Selection */}
          <div className="space-y-2">
            <Label htmlFor="maxWorkers">Processing Speed</Label>
            <Select
              value={settings.maxWorkersKey || 'Default 10x'}
              onValueChange={(value) => updateSetting('maxWorkersKey', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select processing speed" />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(MAX_WORKER_OPTIONS).map((key) => (
                  <SelectItem key={key} value={key}>
                    {key}
                  </SelectItem>
                ))}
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
