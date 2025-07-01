import { useGetLLMModels } from '@/api/tenant-setting'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { IconAlertCircle, IconRobotFace } from '@tabler/icons-react'
import LLMModelCard from './components/llm-model-card'

export default function LLMModels() {
  const { data, isLoading, error, refetch } = useGetLLMModels()

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="h-48 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">LLM Models</h1>
          <p className="text-muted-foreground">
            Configure and manage Large Language Models for your tenant.
          </p>
        </div>
        
        <Alert variant="destructive">
          <IconAlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Failed to load LLM models. Please try again.</span>
            <button
              onClick={() => refetch()}
              className="ml-4 text-sm underline hover:no-underline"
            >
              Retry
            </button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const models = data?.models || []
  const enabledCount = models.filter(model => model.enabled).length
  const totalCount = models.length

  return (
    <div className="space-y-6 w-full">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <IconRobotFace className="h-7 w-7 text-blue-600" />
              LLM Models
            </h1>
            <p className="text-muted-foreground">
              Configure and manage Large Language Models for your tenant.
            </p>
          </div>
          
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="px-3 py-1">
              {enabledCount} of {totalCount} enabled
            </Badge>
          </div>
        </div>
      </div>

      {models.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <IconRobotFace className="h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No LLM Models Available
          </h3>
          <p className="text-gray-500 max-w-md">
            There are currently no LLM models configured for your tenant. 
            Contact your administrator to set up models.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 pb-6">
          {models.map((model) => (
            <LLMModelCard key={model.id} model={model} />
          ))}
        </div>
      )}
    </div>
  )
}