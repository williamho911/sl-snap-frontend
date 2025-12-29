import { createFileRoute } from '@tanstack/react-router'
import ClassifierTemplateSettings from '@/features/app/settings/classifier-template'

export const Route = createFileRoute('/_authenticated/settings/classifier-templates/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <ClassifierTemplateSettings />
}
