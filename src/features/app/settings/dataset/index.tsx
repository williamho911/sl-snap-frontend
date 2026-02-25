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
        <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Datasets</h2>
            <p className='text-muted-foreground'>
              Upload and manage your datasets for classification.
            </p>
          </div>
        </div>
        <FileUploadEnhanced />
        <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
          <DocumentTable
            data={data?.items || []}
            totalItems={data?.count || 0}
            columns={columns}
            pagination={pagination}
            setPagination={setPagination}
          />
        </div>
      </Main>
    </DocumentProvider>
  )
}
