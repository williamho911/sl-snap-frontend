import Cookies from 'js-cookie'
import { createFileRoute, Outlet } from '@tanstack/react-router'
import moment from 'moment'
import { useGetTenantSubscriptionQuery } from '@/api/tenant'
import { cn } from '@/lib/utils'
import { SearchProvider } from '@/context/search-context'
import { SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { ErrorBoundary } from '@/components/ui/error-boundary'
import WarningButton from '@/components/warning-button'

export const Route = createFileRoute('/_authenticated')({
  preload: true,
  loader: async () => {
    // add isAuthenticated here
    //const {data, error} = await userService.getCurrentUserDetail();
    // const { user } = useStore.getState();
    // if(!user)
    //   return redirect({ to: '/sign-in'});
  },
  component: RouteComponent,
})

function RouteComponent() {
  const defaultOpen = false // Set sidebar collapsed by default
  const { isFetching, data } = useGetTenantSubscriptionQuery()
  if (isFetching) return

  const endDate = moment(data?.endDate)
  const formattedEndDate = endDate.format('MMMM D, YYYY')
  const currentDate = moment()
  const differenceInDays = endDate.diff(currentDate, 'days')
  const hasAtLeast30DaysLeft = differenceInDays <= 30
  const expirationMessage = `This account will be expired on ${formattedEndDate}. Please contact administrator`

  return (
    <SearchProvider>
      <SidebarProvider defaultOpen={defaultOpen}>
        {/*<SkipToMain />*/}
        <AppSidebar />
        <div
          id='content'
          className={cn(
            'max-w-full w-full ml-auto',
            'peer-data-[state=collapsed]:w-[calc(100%-var(--sidebar-width-icon)-1rem)]',
            'peer-data-[state=expanded]:w-[calc(100%-var(--sidebar-width))]',
            'transition-[width] ease-linear duration-200',
            'h-svh flex flex-col',
            'group-data-[scroll-locked=1]/body:h-full',
            'group-data-[scroll-locked=1]/body:has-[main.fixed-main]:h-svh'
          )}
        >
          {/* {hasAtLeast30DaysLeft && (
            <div className='mt-2 flex items-center justify-between space-y-2 flex-wrap'>
              <WarningButton message={expirationMessage} />
            </div>
          )} */}
          <ErrorBoundary level='feature' name='Page content'>
            <Outlet />
          </ErrorBoundary>
        </div>
      </SidebarProvider>
    </SearchProvider>
  )
}
