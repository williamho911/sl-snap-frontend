import React, { useState } from 'react'
import { PaginationState } from '@tanstack/react-table'
import { useSubscriptionHistoryQuery } from '@/api/subscription'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { SubscriptionHistoryPrimaryButtons } from '@/features/app/subscription-history/components/primary-buttons.tsx'
import { columns } from '@/features/app/subscription-history/components/subscription-history-columns.tsx'
import { SubscriptionHistoryDialogs } from '@/features/app/subscription-history/components/subscription-history-dialogs.tsx'
import { SubscriptionHistoryTable } from '@/features/app/subscription-history/components/subscription-history-table.tsx'
import SubscriptionHistoryProvider from '@/features/app/subscription-history/context/subscription-history-context.tsx'

interface Props {
  tenantId: string
  showBackButton?: boolean
}
export default function SubscriptionHistory({ tenantId, showBackButton = true }: Props) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const { data, isPending } = useSubscriptionHistoryQuery(
    tenantId,
    pagination,
    {
      staleTime: 0,
    }
  )
  if (isPending) return <>loading...</>

  return (
    <SubscriptionHistoryProvider>
      <Header></Header>

      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>
              Subscription History
            </h2>
            <p className='text-muted-foreground'>
              View current and past client subscriptions.
            </p>
          </div>
          <SubscriptionHistoryPrimaryButtons showBackButton={showBackButton} />
        </div>
        <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
          <SubscriptionHistoryTable
            data={data?.items ?? []}
            totalItems={data?.count || 0}
            columns={columns}
            pagination={pagination}
            setPagination={setPagination}
          />
        </div>
      </Main>
      <SubscriptionHistoryDialogs />
    </SubscriptionHistoryProvider>
  )
}
