import React, { useState } from 'react'
import { PaginationState } from '@tanstack/react-table'
import { useDocumentFieldValueListQuery } from '@/api/document'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { columns } from '@/features/app/settings/document/components/document-columns.tsx'
import { DocumentMappingValueTable } from '@/features/app/settings/document/components/document-mapping-value-table.tsx'
import DocumentProvider from '@/features/app/settings/document/context/document-context.tsx'

interface Props {
  documentFieldId: string
  documentDetail: any
}

export default function DocumentValueMapSettings({
  documentFieldId,
  documentDetail,
}: Props) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const { data, isPending } = useDocumentFieldValueListQuery(
    pagination,
    documentFieldId,
    {
      staleTime: 0,
    }
  )
  if (isPending) return <>loading...</>

  return (
    <DocumentProvider>
      {/*===== Top Heading =====*/}
      <Header></Header>

      {/* ===== Main ===== */}
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight text-primary-800'>
            Data Validation Results
          </h1>
        </div>
        <div className='min-h-screen bg-background text-foreground'>
          <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
            <DocumentMappingValueTable
              documentDetail={documentDetail}
              documentFieldId={documentFieldId}
              data={data?.items || []}
              totalItems={data?.count || 0}
              columns={columns}
              pagination={pagination}
              setPagination={setPagination}
            />
          </div>
        </div>
      </Main>
    </DocumentProvider>
  )
}
