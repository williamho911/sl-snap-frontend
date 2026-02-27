import { createFileRoute } from '@tanstack/react-router'
import { documentService } from '@/api/dataset'
import DocumentValueMapSettings from '@/features/app/settings/dataset/document-mapping-value.index.tsx'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute(
  '/_authenticated/settings/datasets/$documentFieldId/values',
)({
  beforeLoad: () => requireRoles([USER_ROLES.superuser, USER_ROLES.user_admin]),
  loader: async ({ params }) => {
    const { documentFieldId } = params
    const documentDetail =
      await documentService.getDocumentFields(documentFieldId)

    return {
      documentFieldId,
      documentDetail,
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const data: { documentFieldId: string; documentDetail: unknown } =
    Route.useLoaderData()

  return (
    <DocumentValueMapSettings
      documentFieldId={data.documentFieldId}
      documentDetail={data.documentDetail}
    />
  )
}
