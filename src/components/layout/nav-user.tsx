import { useState } from 'react'
import { useStore } from '@/store/store.ts'
import { ChevronDown, ChevronUp, LogOut, Trash2, Loader2 } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAppLayout } from '@/features/app/useAppLayout.ts'
import { useArchiveAllChatsMutation } from '@/api/chat'

const roleLabels: Record<string, string> = {
  superuser: 'Super Admin',
  admin: 'User Admin',
  user_admin: 'User Admin',
  user: 'User',
}

export function NavUser() {
  const { user } = useStore.getState()
  const { isMobile } = useSidebar()
  const { handleLogout } = useAppLayout()
  const archiveAllMutation = useArchiveAllChatsMutation()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  const displayName = user?.name || user?.email?.split('@')[0] || ''
  const roleLabel = user?.role ? roleLabels[user.role] ?? user.role : ''

  const handleDeleteAllChats = async () => {
    await archiveAllMutation.mutateAsync()
    setShowDeleteAllDialog(false)
    setDeleteConfirmText('')
    // Notify the agent page to clear the active chat
    window.dispatchEvent(new Event('chats-deleted-all'))
  }

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size='lg'
                className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
              >
                <Avatar className='h-8 w-8 rounded-lg'>
                  <AvatarFallback className='rounded-lg uppercase'>
                    {displayName[0]}
                  </AvatarFallback>
                </Avatar>
                <div className='grid flex-1 text-left text-sm leading-tight'>
                  <span className='truncate font-semibold'>{displayName}</span>
                  <span className='truncate text-xs text-muted-foreground'>
                    {roleLabel}
                  </span>
                </div>
                {dropdownOpen ? (
                  <ChevronUp className='ml-auto size-4' />
                ) : (
                  <ChevronDown className='ml-auto size-4' />
                )}
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className='min-w-56 rounded-lg'
              side={isMobile ? 'bottom' : 'right'}
              align='end'
              sideOffset={4}
            >
              <DropdownMenuLabel className='p-0 font-normal'>
                <div className='flex items-center gap-2 px-1 py-1.5 text-left text-sm'>
                  <Avatar className='h-8 w-8 rounded-lg shrink-0'>
                    <AvatarImage src={user?.avatar} alt={displayName} />
                    <AvatarFallback className='rounded-lg uppercase'>
                      {displayName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className='grid flex-1 text-left text-sm leading-tight'>
                    <span className='break-all font-semibold'>{user?.email}</span>
                    <Badge variant='outline' className='w-fit text-xs mt-0.5'>
                      {roleLabel}
                    </Badge>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setShowDeleteAllDialog(true)}
              >
                <Trash2 />
                Clear chat history
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <Dialog open={showDeleteAllDialog} onOpenChange={(open) => { if (!open) { setShowDeleteAllDialog(false); setDeleteConfirmText(''); } }}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>Delete All Chats</DialogTitle>
            <DialogDescription>
              This will permanently delete all your chat conversations. This action cannot be undone. Type <span className="font-mono font-bold text-foreground">DELETE</span> to confirm.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
            className="rounded-lg font-mono"
          />
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => { setShowDeleteAllDialog(false); setDeleteConfirmText(''); }}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAllChats}
              disabled={deleteConfirmText !== 'DELETE' || archiveAllMutation.isPending}
              className="rounded-lg"
            >
              {archiveAllMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Delete All Chats'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
