import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { Overview } from './components/overview.tsx'

export default function Dashboard() {
  return (
    <>
      {/*===== Top Heading =====*/}
      <Header>
        {/*<TopNav links={topNav} />*/}
        {/*<div className='ml-auto flex items-center space-x-4'>*/}
        {/*  <ThemeSwitch />*/}
        {/*  <ProfileDropdown />*/}
        {/*</div>*/}
      </Header>

      {/* ===== Main ===== */}
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight text-primary-800'>
            Dashboard
          </h1>
        </div>
      </Main>
    </>
  )
}

const topNav = [
  {
    title: 'Overview',
    href: 'dashboard/overview',
    isActive: true,
    disabled: false,
  },
]
