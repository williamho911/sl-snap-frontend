import { useState } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useToast } from '@/hooks/use-toast'
import { useUpdateLLMModel } from '@/api/tenant-setting'
import { LLMModel } from '@/api/tenant-setting/tenant-setting.types'
import { cn } from '@/lib/utils'

interface LLMModelCardProps {
  model: LLMModel
}

export default function LLMModelCard({ model }: LLMModelCardProps) {
  const [isToggling, setIsToggling] = useState(false)
  const { toast } = useToast()
  const updateLLMModelMutation = useUpdateLLMModel()

  const handleToggle = async (enabled: boolean) => {
    setIsToggling(true)
    
    try {
      await updateLLMModelMutation.mutateAsync({
        modelId: model.id,
        payload: { enabled },
      })
      
      toast({
        title: enabled ? 'Model Enabled' : 'Model Disabled',
        description: `${model.name} has been ${enabled ? 'enabled' : 'disabled'} successfully.`,
      })
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to update model status. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsToggling(false)
    }
  }

  return (
    <Card className={cn(
      'relative transition-all duration-200 hover:shadow-lg',
      model.enabled 
        ? 'border-primary-500 bg-primary-500/5 hover:border-primary-600' 
        : 'border-muted bg-muted/30 hover:border-muted-foreground/30'
    )}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className={cn(
              "text-lg font-semibold truncate",
              model.enabled ? "text-primary-700" : "text-muted-foreground"
            )}>
              {model.name}
            </h3>
            <div className="flex items-center space-x-2 mt-1">
              <Badge 
                variant={model.enabled ? "default" : "secondary"} 
                className={cn(
                  "text-xs",
                  model.enabled 
                    ? "bg-primary-500 text-white" 
                    : "bg-muted text-muted-foreground"
                )}
              >
                {model.provider}
              </Badge>
            </div>
          </div>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex-shrink-0">
                  <Switch
                    checked={model.enabled}
                    onCheckedChange={handleToggle}
                    disabled={isToggling || updateLLMModelMutation.isPending}
                    className="data-[state=checked]:bg-primary-500"
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                {model.enabled ? 'Disable model' : 'Enable model'}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <p className={cn(
          "text-sm mb-4 leading-relaxed",
          model.enabled ? "text-gray-700" : "text-muted-foreground"
        )}>
          {model.description}
        </p>
        
        {model.capabilities && model.capabilities.length > 0 && (
          <div className="mb-4">
            <p className={cn(
              "text-xs font-medium mb-2",
              model.enabled ? "text-gray-700" : "text-muted-foreground"
            )}>
              Capabilities
            </p>
            <div className="flex flex-wrap gap-1">
              {model.capabilities.map((capability, index) => (
                <Badge 
                  key={index} 
                  variant="outline" 
                  className={cn(
                    "text-xs px-2 py-1",
                    model.enabled 
                      ? "border-primary-200 text-primary-700" 
                      : "border-muted text-muted-foreground"
                  )}
                >
                  {capability}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        {model.pricing && (
          <div className={cn(
            "pt-2 border-t",
            model.enabled ? "border-primary-200" : "border-muted"
          )}>
            <p className={cn(
              "text-xs font-medium mb-1",
              model.enabled ? "text-gray-700" : "text-muted-foreground"
            )}>
              Pricing
            </p>
            <div className={cn(
              "flex justify-between text-xs",
              model.enabled ? "text-gray-600" : "text-muted-foreground"
            )}>
              <span>Input: ${model.pricing.inputCost.toFixed(4)}</span>
              <span>Output: ${model.pricing.outputCost.toFixed(4)}</span>
            </div>
            <p className={cn(
              "text-xs mt-1",
              model.enabled ? "text-gray-500" : "text-muted-foreground"
            )}>
              per 1K tokens
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}