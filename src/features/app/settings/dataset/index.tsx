import React, { useState } from 'react'
import { PaginationState } from '@tanstack/react-table'
import { useDocumentListQuery } from '@/api/dataset'
import FileUploadEnhanced from '@/components/file-upload-enhanced.tsx'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { useDocumentColumns } from '@/features/app/settings/dataset/components/document-columns.tsx'
import { DocumentTable } from '@/features/app/settings/dataset/components/document-table.tsx'
import DocumentProvider from '@/features/app/settings/dataset/context/document-context.tsx'

export default function DocumentSettings() {
  const columns = useDocumentColumns()
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const { data, isPending } = useDocumentListQuery(pagination, {
    staleTime: 0,
    refetchInterval: 3000, // Refetch every 3 seconds
  })
  if (isPending) return <>loading...</>

  return (
    <DocumentProvider>
      {/*===== Top Heading =====*/}
      <Header></Header>

      {/* ===== Main ===== */}
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight text-primary-800'>
            Datasets
          </h1>
        </div>
        <div className='min-h-screen text-foreground'>
          <div className='container space-y-6 px-0'>
            <div className='py-10'>
              <FileUploadEnhanced />
            </div>
            <div className='pb-8'>
              <DocumentTable
                data={data?.items || []}
                totalItems={data?.count || 0}
                columns={columns}
                pagination={pagination}
                setPagination={setPagination}
              />
            </div>
          </div>
        </div>
      </Main>
    </DocumentProvider>
  )
}
