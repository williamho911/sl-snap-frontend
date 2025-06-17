import { createFileRoute } from '@tanstack/react-router'
import { documentService } from '@/api/document'
import DocumentValueMapSettings from '@/features/app/settings/document/document-mapping-value.index.tsx'

export const Route = createFileRoute(
  '/_authenticated/settings/documents/$documentFieldId/values'
)({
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
