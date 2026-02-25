/**
 * Chat Sidebar Component
 * Clean, professional glassmorphism design
 */

import { useState, useRef, useEffect } from 'react'
import {
  Plus,
  MessageSquare,
  PanelLeftClose,
  PanelLeft,
  Pencil,
  Trash2,
  Loader2,
  Database,
  Check,
  X
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MultiSelect } from '@/components/multi-select'
import { Skeleton } from '@/components/ui/skeleton'
import { useChatsListQuery, useArchiveChatMutation, useUpdateChatTitleMutation } from '@/api/chat'
import type { Chat } from '@/api/chat'

interface DatasetOption {
  label: string
  value: string
}

interface ChatSidebarProps {
  activeChatId: string | null
  onSelectChat: (chatId: string) => void
  onNewChat: () => void
  isCollapsed: boolean
  onToggleCollapse: () => void
  // Dataset filter props
  selectedDatasets: string[]
  datasetOptions: DatasetOption[]
  onDatasetsChange: (datasets: string[]) => void
  datasetsLoading: boolean
}

export function ChatSidebar({
  activeChatId,
  onSelectChat,
  onNewChat,
  isCollapsed,
  onToggleCollapse,
  selectedDatasets,
  datasetOptions,
  onDatasetsChange,
  datasetsLoading
}: ChatSidebarProps) {
  const { data: chatsData, isLoading } = useChatsListQuery({ limit: 50 })
  const archiveMutation = useArchiveChatMutation()
  const updateTitleMutation = useUpdateChatTitleMutation()

  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [newTitle, setNewTitle] = useState('')
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null)
  const editInputRef = useRef<HTMLInputElement>(null)

  const chats = chatsData?.chats || []

  // Auto-focus the inline edit input when editing starts
  useEffect(() => {
    if (editingChatId && editInputRef.current) {
      editInputRef.current.focus()
      editInputRef.current.select()
    }
  }, [editingChatId])

  const handleEditTitle = (chat: Chat) => {
    setEditingChatId(chat.id)
    setNewTitle(chat.title)
  }

  const handleSaveTitle = async () => {
    if (!editingChatId) return

    const chat = chats.find((c) => c.id === editingChatId)
    // If unchanged or empty, just close the editor
    if (!newTitle.trim() || newTitle.trim() === chat?.title) {
      handleCancelEdit()
      return
    }

    await updateTitleMutation.mutateAsync({
      chatId: editingChatId,
      title: newTitle.trim()
    })
    setEditingChatId(null)
    setNewTitle('')
  }

  const handleCancelEdit = () => {
    setEditingChatId(null)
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
        {/* Datasets indicator with badge */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="h-9 w-9 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors relative"
          title={`Datasets (${selectedDatasets.length} selected)`}
        >
          <Database className="h-4 w-4 text-gray-500" />
          {selectedDatasets.length > 0 && (
            <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px] font-medium bg-blue-500 text-white rounded-full flex items-center justify-center">
              {selectedDatasets.length}
            </span>
          )}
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

        {/* Datasets Filter */}
        <div className="space-y-1.5">
          {datasetsLoading ? (
            <Skeleton className="h-10 w-full rounded-lg" />
          ) : (
            <MultiSelect
              options={datasetOptions}
              value={selectedDatasets}
              onValueChange={onDatasetsChange}
              placeholder="Select at least 1 dataset..."
              maxCount={2}
              className={cn(
                "w-full",
                selectedDatasets.length === 0 && "ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-gray-900"
              )}
            />
          )}
        </div>

        {/* New Chat Button */}
        <Button
          variant="outline"
          onClick={onNewChat}
          className="w-full h-10 rounded-lg border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium"
          disabled={selectedDatasets.length === 0}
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
                  "group flex items-center px-3 py-2.5 rounded-lg cursor-pointer transition-colors",
                  activeChatId === chat.id
                    ? "bg-gray-100 dark:bg-gray-800"
                    : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
                )}
              >
                {editingChatId === chat.id ? (
                  /* Inline edit mode */
                  <>
                    <input
                      ref={editInputRef}
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveTitle()
                        if (e.key === 'Escape') handleCancelEdit()
                      }}
                      onBlur={handleCancelEdit}
                      className="flex-1 min-w-0 text-sm text-gray-700 dark:text-gray-200 bg-transparent outline-none border-b border-blue-400 py-0"
                    />
                    <div className="flex items-center flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={handleSaveTitle}
                        disabled={!newTitle.trim() || updateTitleMutation.isPending}
                        className="h-7 w-7 rounded-md"
                        title="Save"
                      >
                        {updateTitleMutation.isPending
                          ? <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />
                          : <Check className="h-3.5 w-3.5 text-blue-500" />
                        }
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={handleCancelEdit}
                        className="h-7 w-7 rounded-md"
                        title="Cancel"
                      >
                        <X className="h-3.5 w-3.5 text-gray-400" />
                      </Button>
                    </div>
                  </>
                ) : (
                  /* Normal display mode */
                  <>
                    <button
                      onClick={() => onSelectChat(chat.id)}
                      className="flex-1 min-w-0 text-left"
                      title={chat.title}
                    >
                      <div className="truncate text-sm text-gray-700 dark:text-gray-200">
                        {chat.title}
                      </div>
                    </button>

                    <div className="flex items-center flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => { e.stopPropagation(); handleEditTitle(chat); }}
                        className="h-7 w-7 rounded-md"
                        title="Rename"
                      >
                        <Pencil className="h-3.5 w-3.5 text-gray-400" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => { e.stopPropagation(); setDeletingChatId(chat.id); }}
                        className="h-7 w-7 rounded-md hover:text-red-500"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-gray-400" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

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
