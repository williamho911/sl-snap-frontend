import { createFileRoute } from '@tanstack/react-router'
import DocumentMapSettings from '@/features/app/settings/dataset/document-mapping.index.tsx'

export const Route = createFileRoute(
  '/_authenticated/settings/datasets/$documentId/mappings',
)({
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
