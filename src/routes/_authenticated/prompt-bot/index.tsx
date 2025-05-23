import { createFileRoute } from '@tanstack/react-router'
import PromptBot from '@/features/app/prompt-bot'

export const Route = createFileRoute('/_authenticated/prompt-bot/')({
  component: PromptBot,
})
