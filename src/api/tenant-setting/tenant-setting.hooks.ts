import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { tenantSettingService } from './tenant-setting.service'
import { UpdateLLMModelRequest } from './tenant-setting.types'

export const GET_LLM_MODELS_QUERY_KEY = 'get-llm-models'

export const useGetLLMModels = () => {
  return useQuery({
    queryKey: [GET_LLM_MODELS_QUERY_KEY],
    queryFn: () => tenantSettingService.getLLMModels(),
  })
}

export const useUpdateLLMModel = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      modelId,
      payload,
    }: {
      modelId: string
      payload: UpdateLLMModelRequest
    }) => tenantSettingService.updateLLMModel(modelId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [GET_LLM_MODELS_QUERY_KEY],
      })
    },
  })
}