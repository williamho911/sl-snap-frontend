import { useMemo } from 'react'
import { useGetUsersQuery } from '@/api/user/user.hook'
import { useStore } from '@/store'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { getColumns } from '@/features/app/user/components/users-columns.tsx'
import { UsersDialogs } from '@/features/app/user/components/users-dialogs.tsx'
import { UsersPrimaryButtons } from '@/features/app/user/components/users-primary-buttons.tsx'
import { UsersTable } from '@/features/app/user/components/users-table.tsx'
import UsersProvider from '@/features/app/user/context/users-context.tsx'

export default function User() {
  const { data: users, isPending } = useGetUsersQuery({ staleTime: 0 })
  const user = useStore.use.user()
  const columns = useMemo(() => getColumns(user?.role), [user?.role])

  if (isPending) return <>loading...</>

  return (
    <UsersProvider>
      {/*===== Top Heading =====*/}
      <Header></Header>

      {/* ===== Main ===== */}
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Users</h2>
            <p className='text-muted-foreground'>
              Manage your users and their roles here.
            </p>
          </div>
          <UsersPrimaryButtons />
        </div>
        {/*<div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>*/}
        {/*  <Button*/}
        {/*      variant='outline'*/}
        {/*      size='sm'*/}
        {/*      className={`border border-yellow-300 bg-yellow-50 hover:bg-yellow-100 dark:border-yellow-700`}*/}
        {/*  >*/}
        {/*    This account will be expired on March 23, 2025*/}
        {/*  </Button>*/}
        {/*</div>*/}
        <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
          <UsersTable data={users?.data ?? []} columns={columns} />
        </div>
      </Main>
      <UsersDialogs />
    </UsersProvider>
  )
}
