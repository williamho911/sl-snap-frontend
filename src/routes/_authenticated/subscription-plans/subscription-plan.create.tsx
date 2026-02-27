import React from 'react'
import { createFileRoute } from '@tanstack/react-router'
import ContentSection from '@/components/content-section.tsx'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import SubscriptionPlanForm from '@/features/app/subscription-plan/components/subscription-plan-form.tsx'
import { requireRoles } from '@/utils/role-guard'
import { USER_ROLES } from '@/api/user/user.types'

export const Route = createFileRoute(
  '/_authenticated/subscription-plans/subscription-plan/create'
)({
  beforeLoad: () => requireRoles([USER_ROLES.superuser]),
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <>
      <Header></Header>

      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>
              Create a subscription plan
            </h2>
          </div>
        </div>
        <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
          <ContentSection
            title='Basic Plan Info.'
            desc='This is for creating plan which can be assigned to tenant subscription.'
          >
            <SubscriptionPlanForm />
          </ContentSection>
        </div>
      </Main>
    </>
  )
}
