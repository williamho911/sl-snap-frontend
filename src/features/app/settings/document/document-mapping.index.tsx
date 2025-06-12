import React, { useState } from 'react'
import { PaginationState } from '@tanstack/react-table'
import { useDocumentMappingsQuery } from '@/api/document'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { DocumentMappingTable } from '@/features/app/settings/document/components/document-mapping-table.tsx'
import DocumentMapProvider from '@/features/app/settings/document/context/document-map-context.tsx'

interface Props {
  documentId: string
}

export default function DocumentMapSettings({ documentId }: Props) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const { data, isPending } = useDocumentMappingsQuery(documentId, {
    staleTime: 0,
  })
  if (isPending) return <>loading...</>

  return (
    <DocumentMapProvider>
      {/*===== Top Heading =====*/}
      <Header></Header>

      {/* ===== Main ===== */}
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight text-primary-800'>
            Edit Document Mappings
          </h1>
        </div>
        <div className='min-h-screen bg-background text-foreground'>
          <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
            <DocumentMappingTable
              documentId={documentId}
              data={data?.data}
              totalItems={data?.totalRows || 0}
              columns={data?.columns}
              pagination={pagination}
              setPagination={setPagination}
            />
          </div>
        </div>
      </Main>
    </DocumentMapProvider>
  )
}
