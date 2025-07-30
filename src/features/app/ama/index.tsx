import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { ChatInterface } from './components/chat-interface'

export default function AMA() {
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
      <Main className="flex flex-col h-full">
        <div className="flex-1 min-h-0">
          <ChatInterface />
        </div>
      </Main>
    </>
  )
}
