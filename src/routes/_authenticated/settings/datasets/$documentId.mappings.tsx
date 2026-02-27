import { createFileRoute } from '@tanstack/react-router'
import DocumentMapSettings from '@/features/app/settings/dataset/document-mapping.index.tsx'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute(
  '/_authenticated/settings/datasets/$documentId/mappings',
)({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
  loader: ({ params }) => {
    const { documentId } = params

    return {
      documentId,
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const data: { documentId: string } = Route.useLoaderData()

  return <DocumentMapSettings documentId={data.documentId} />
}
