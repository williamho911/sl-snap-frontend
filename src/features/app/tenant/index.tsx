import React, { useState } from 'react'
import { PaginationState } from '@tanstack/react-table'
import { useGetTenantsQuery } from '@/api/tenant'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { columns } from '@/features/app/tenant/components/tenants-columns.tsx'
import { TenantsDialogs } from '@/features/app/tenant/components/tenants-dialogs.tsx'
import { TenantsPrimaryButtons } from '@/features/app/tenant/components/tenants-primary-buttons.tsx'
import { TenantsTable } from '@/features/app/tenant/components/tenants-table.tsx'
import TenantsProvider from '@/features/app/tenant/context/tenants-context.tsx'

export default function Tenant() {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const { data, isPending, refetch } = useGetTenantsQuery(pagination, {
    staleTime: 0,
  })
  if (isPending) return <>loading...</>

  return (
    <TenantsProvider>
      <Header></Header>

      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Clients</h2>
            <p className='text-muted-foreground'>Manage your clients.</p>
          </div>
          <TenantsPrimaryButtons />
        </div>
        <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
          <TenantsTable
            data={data ?? []}
            columns={columns}
            pagination={pagination}
            setPagination={setPagination}
          />
        </div>
      </Main>
      <TenantsDialogs />
    </TenantsProvider>
  )
}
