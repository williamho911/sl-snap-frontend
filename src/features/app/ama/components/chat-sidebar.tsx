/**
 * Chat Sidebar Component
 * Clean, professional glassmorphism design
 */

import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import {
  Plus,
  MessageSquare,
  PanelLeftClose,
  PanelLeft,
  MoreHorizontal,
  Pencil,
  Trash2,
  Loader2
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useChatsListQuery, useArchiveChatMutation, useUpdateChatTitleMutation } from '@/api/chat'
import type { Chat } from '@/api/chat'

interface ChatSidebarProps {
  activeChatId: string | null
  onSelectChat: (chatId: string) => void
  onNewChat: () => void
  isCollapsed: boolean
  onToggleCollapse: () => void
}

export function ChatSidebar({
  activeChatId,
  onSelectChat,
  onNewChat,
  isCollapsed,
  onToggleCollapse
}: ChatSidebarProps) {
  const { data: chatsData, isLoading } = useChatsListQuery({ limit: 50 })
  const archiveMutation = useArchiveChatMutation()
  const updateTitleMutation = useUpdateChatTitleMutation()

  const [editingChat, setEditingChat] = useState<Chat | null>(null)
  const [newTitle, setNewTitle] = useState('')
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null)

  const chats = chatsData?.chats || []

  const handleEditTitle = (chat: Chat) => {
    setEditingChat(chat)
    setNewTitle(chat.title)
  }

  const handleSaveTitle = async () => {
    if (!editingChat || !newTitle.trim()) return

    await updateTitleMutation.mutateAsync({
      chatId: editingChat.id,
      title: newTitle.trim()
    })
    setEditingChat(null)
    setNewTitle('')
  }

  const handleDeleteChat = async (chatId: string) => {
    await archiveMutation.mutateAsync(chatId)
    setDeletingChatId(null)
    if (activeChatId === chatId) {
      onNewChat()
    }
  }

  // Collapsed state
  if (isCollapsed) {
    return (
      <div className="w-14 h-full flex flex-col items-center py-4 gap-2 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl border-r border-gray-200/50 dark:border-gray-800/50">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="h-9 w-9 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title="Expand sidebar"
        >
          <PanelLeft className="h-4 w-4 text-gray-500" />
        </Button>
        <div className="w-6 h-px bg-gray-200 dark:bg-gray-700" />
        <Button
          variant="ghost"
          size="icon"
          onClick={onNewChat}
          className="h-9 w-9 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title="New chat"
        >
          <Plus className="h-4 w-4 text-gray-500" />
        </Button>
      </div>
    )
  }

  return (
    <div className="w-72 h-full flex flex-col bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl border-r border-gray-200/50 dark:border-gray-800/50">
      {/* Header */}
      <div className="p-4 space-y-3">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">CHATS</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="h-8 w-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4 text-gray-400" />
          </Button>
        </div>

        {/* New Chat Button */}
        <Button
          variant="outline"
          onClick={onNewChat}
          className="w-full h-10 rounded-lg border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Chat
        </Button>
      </div>

      {/* Divider */}
      <div className="px-4">
        <div className="h-px bg-gray-100 dark:bg-gray-800" />
      </div>

      {/* Chat List */}
      <ScrollArea className="flex-1 px-2 py-2">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            <span className="text-sm text-gray-400">Loading...</span>
          </div>
        ) : chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <MessageSquare className="h-8 w-8 text-gray-300 dark:text-gray-600" />
            <p className="text-sm text-gray-400">No conversations yet</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={cn(
                  "group relative flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors",
                  activeChatId === chat.id
                    ? "bg-gray-100 dark:bg-gray-800"
                    : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
                )}
              >
                {/* Chat icon */}
                <div className="h-8 w-8 rounded-md bg-gray-100 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                  <MessageSquare className="h-4 w-4 text-gray-400" />
                </div>

                {/* Chat info */}
                <button
                  onClick={() => onSelectChat(chat.id)}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="truncate text-sm text-gray-700 dark:text-gray-200">
                    {chat.title}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {formatDistanceToNow(new Date(chat.updated_at), { addSuffix: true })}
                  </div>
                </button>

                {/* Actions dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "h-7 w-7 rounded-md transition-opacity flex-shrink-0",
                        activeChatId === chat.id
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      )}
                    >
                      <MoreHorizontal className="h-4 w-4 text-gray-400" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36 rounded-lg">
                    <DropdownMenuItem
                      onClick={() => handleEditTitle(chat)}
                      className="rounded-md cursor-pointer"
                    >
                      <Pencil className="h-4 w-4 mr-2 text-gray-400" />
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setDeletingChatId(chat.id)}
                      className="rounded-md cursor-pointer text-red-600 focus:text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Edit Title Dialog */}
      <Dialog open={!!editingChat} onOpenChange={() => setEditingChat(null)}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>Rename Chat</DialogTitle>
            <DialogDescription>
              Enter a new title for this conversation.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Chat title"
            className="rounded-lg"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveTitle()
            }}
          />
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setEditingChat(null)}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveTitle}
              disabled={!newTitle.trim() || updateTitleMutation.isPending}
              className="rounded-lg"
            >
              {updateTitleMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Save'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingChatId} onOpenChange={() => setDeletingChatId(null)}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>Delete Chat</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this chat? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeletingChatId(null)}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletingChatId && handleDeleteChat(deletingChatId)}
              disabled={archiveMutation.isPending}
              className="rounded-lg"
            >
              {archiveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Delete'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
