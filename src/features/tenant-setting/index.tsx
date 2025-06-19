import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { Separator } from "@radix-ui/react-separator";
import { IconRobotFace, IconCategory } from "@tabler/icons-react";
import { Outlet } from "@tanstack/react-router";
import SidebarNav from "./components/sidebar-nav";

export default function TenantSettings() {

    return (
        <>
        <Header></Header>
        <Main fixed>
        <div className='space-y-0.5'>
          <h1 className='text-2xl font-bold tracking-tight md:text-3xl'>
            Tenant Settings
          </h1>
          <p className='text-muted-foreground'>
            Manage tenant-specific configurations and preferences.
          </p>
        </div>
        <Separator className='my-4 lg:my-6' />
        <div className='flex flex-1 flex-col space-y-2 md:space-y-2 overflow-hidden lg:flex-row lg:space-x-12 lg:space-y-0'>
          <aside className='top-0 lg:sticky lg:w-1/5'>
            <SidebarNav items={tenantSettingSidebarNavItems} />
          </aside>
          <div className='flex w-full p-1 pr-4 overflow-y-hidden'>
            <Outlet />
          </div>
        </div>
      </Main>
        </>
    )
}

const tenantSettingSidebarNavItems = [
    {
      title: 'LLM Models',
      icon: <IconRobotFace size={18} />,
      href: '/tenant-settings/llm-models',
    },
    {
      title: 'Classifiers',
      icon: <IconCategory size={18} />,
      href: '/tenant-settings/classification-schemas',
    },
  ]
  