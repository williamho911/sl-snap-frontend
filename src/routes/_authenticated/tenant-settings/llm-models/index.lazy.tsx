import { createLazyFileRoute } from '@tanstack/react-router'
import LLMModels from '@/features/tenant-setting/llm-models'

export const Route = createLazyFileRoute(
  '/_authenticated/tenant-settings/llm-models/'
)({
  component: LLMModels,
})
