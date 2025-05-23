import { createFileRoute } from '@tanstack/react-router'
import CustomFieldSettings from "@/features/app/settings/custom-fields";

export const Route = createFileRoute('/_authenticated/settings/custom-fields/')(
  {
    component: RouteComponent,
  },
)

function RouteComponent() {
    return <CustomFieldSettings />
}
