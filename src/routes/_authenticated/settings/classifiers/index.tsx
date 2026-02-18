import { createFileRoute } from '@tanstack/react-router'
import ClassifierTemplateSettings from '@/features/app/settings/classifier'

export const Route = createFileRoute('/_authenticated/settings/classifiers/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <ClassifierTemplateSettings />
}
