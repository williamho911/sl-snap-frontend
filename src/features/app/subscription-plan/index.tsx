import React, { useState } from 'react'
import { PaginationState } from '@tanstack/react-table'
import { useGetPaginatedPlansQuery } from '@/api/subscription'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { columns } from '@/features/app/subscription-plan/components/plans-columns'
import { PlansPrimaryButtons } from '@/features/app/subscription-plan/components/plans-primary-buttons.tsx'
import { PlansTable } from '@/features/app/subscription-plan/components/plans-table'
import { PlansDialogs } from '@/features/app/subscription-plan/components/plans-dialogs.tsx'
import PlansProvider from '@/features/app/subscription-plan/context/plans-context.tsx'

export default function SubscriptionPlan() {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const { data, isPending } = useGetPaginatedPlansQuery(pagination, {
    staleTime: 0,
  })
  if (isPending) return <>loading...</>

  return (
    <PlansProvider>
      <Header></Header>

      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>
              Subscription Plans
            </h2>
            <p className='text-muted-foreground'>
              Manage subscription plans that clients can subscribe to.
            </p>
          </div>
          <PlansPrimaryButtons />
        </div>
        <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
          <PlansTable
            data={data}
            columns={columns}
            pagination={pagination}
            setPagination={setPagination}
          />
        </div>
      </Main>
      <PlansDialogs />
    </PlansProvider>
  )
}
