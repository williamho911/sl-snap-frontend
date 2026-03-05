import { useEffect, useState, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Markdown } from 'tiptap-markdown'
import {
  Bold,
  Italic,
  Heading3,
  List,
  ListOrdered,
  Code2,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import './rich-text-editor.css'

interface RichTextEditorProps {
  value: string
  onChange: (md: string) => void
  placeholder?: string
  className?: string
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  className,
}: RichTextEditorProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [3] },
      }),
      Placeholder.configure({
        placeholder: placeholder ?? 'Enter description...',
      }),
      Markdown,
    ],
    content: value,
    onUpdate: ({ editor }) => {
      const md = editor.storage.markdown.getMarkdown()
      onChange(md)
    },
  })

  // Sync external value changes (e.g. form reset when dialog opens)
  useEffect(() => {
    if (!editor) return
    const current = editor.storage.markdown.getMarkdown()
    if (value !== current) {
      editor.commands.setContent(value)
    }
  }, [value, editor])

  // Close fullscreen on Escape
  useEffect(() => {
    if (!isFullscreen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isFullscreen])

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev)
  }, [])

  if (!editor) return null

  const toolbarButtons = (
    <>
      <ToolbarButton
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Bold"
      >
        <Bold className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Italic"
      >
        <Italic className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('heading', { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        title="Heading"
      >
        <Heading3 className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="Bullet List"
      >
        <List className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="Ordered List"
      >
        <ListOrdered className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        title="Code Block"
      >
        <Code2 className="h-4 w-4" />
      </ToolbarButton>
    </>
  )

  if (isFullscreen) {
    return (
      <>
        {/* Placeholder to keep layout stable when editor goes fullscreen */}
        <div className="h-[186px]" />

        <div className="rich-text-editor fixed inset-0 z-50 flex flex-col bg-background">
          {/* Toolbar */}
          <div className="flex items-center gap-0.5 border-b px-4 py-2">
            {toolbarButtons}
            <div className="ml-auto">
              <ToolbarButton
                active={false}
                onClick={toggleFullscreen}
                title="Exit fullscreen (Esc)"
              >
                <Minimize2 className="h-4 w-4" />
              </ToolbarButton>
            </div>
          </div>

          {/* Editor fills remaining space */}
          <div className="flex-1 overflow-y-auto px-4">
            <div className="mx-auto max-w-3xl">
              <EditorContent editor={editor} />
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <div
      className={cn(
        'rich-text-editor rounded-md border border-input bg-background ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
        className,
      )}
    >
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 border-b px-2 py-1">
        {toolbarButtons}
        <div className="ml-auto">
          <ToolbarButton
            active={false}
            onClick={toggleFullscreen}
            title="Expand fullscreen"
          >
            <Maximize2 className="h-4 w-4" />
          </ToolbarButton>
        </div>
      </div>

      {/* Editor */}
      <EditorContent editor={editor} />
    </div>
  )
}

function ToolbarButton({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean
  onClick: () => void
  title: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        'inline-flex items-center justify-center rounded p-1.5 text-sm transition-colors hover:bg-muted',
        active && 'bg-muted text-foreground',
      )}
    >
      {children}
    </button>
  )
}
