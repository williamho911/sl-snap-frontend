"use client"

import React, { useMemo, useState } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { motion } from "framer-motion"
import { Ban, ChevronRight, Code2, Loader2, BrainCircuit } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { FilePreview } from "@/components/ui/file-preview"
import { MarkdownRenderer } from "@/components/ui/markdown-renderer"

const chatBubbleVariants = cva(
  "group/message relative break-words rounded-lg p-3 text-sm sm:max-w-[70%]",
  {
    variants: {
      isUser: {
        true: "bg-primary text-primary-foreground",
        false: "bg-muted text-foreground",
      },
      animation: {
        none: "",
        slide: "duration-300 animate-in fade-in-0",
        scale: "duration-300 animate-in fade-in-0 zoom-in-75",
        fade: "duration-500 animate-in fade-in-0",
      },
    },
    compoundVariants: [
      {
        isUser: true,
        animation: "slide",
        class: "slide-in-from-right",
      },
      {
        isUser: false,
        animation: "slide",
        class: "slide-in-from-left",
      },
      {
        isUser: true,
        animation: "scale",
        class: "origin-bottom-right",
      },
      {
        isUser: false,
        animation: "scale",
        class: "origin-bottom-left",
      },
    ],
  }
)

type Animation = VariantProps<typeof chatBubbleVariants>["animation"]

interface Attachment {
  name?: string
  contentType?: string
  url: string
}

interface PartialToolCall {
  state: "partial-call"
  toolName: string
}

interface ToolCall {
  state: "call"
  toolName: string
}

interface ToolResult {
  state: "result"
  toolName: string
  result: {
    __cancelled?: boolean
    [key: string]: any
  }
}

type ToolInvocation = PartialToolCall | ToolCall | ToolResult

interface ReasoningPart {
  type: "reasoning"
  reasoning: string
}

interface ToolInvocationPart {
  type: "tool-invocation"
  toolInvocation: ToolInvocation
}

interface TextPart {
  type: "text"
  text: string
}

// For compatibility with AI SDK types, not used
interface SourcePart {
  type: "source"
  source?: any
}

interface FilePart {
  type: "file"
  mimeType: string
  data: string
}

interface StepStartPart {
  type: "step-start"
}

type MessagePart =
  | TextPart
  | ReasoningPart
  | ToolInvocationPart
  | SourcePart
  | FilePart
  | StepStartPart

export interface Message {
  id: string
  role: "user" | "assistant" | (string & {})
  content: string
  createdAt?: Date
  experimental_attachments?: Attachment[]
  toolInvocations?: ToolInvocation[]
  parts?: MessagePart[]
  isStreaming?: boolean
  cancelled?: boolean
  analyticsCharts?: import('@/api/agent/ama.types').AnalyticsChartItem[]
}

export interface ChatMessageProps extends Message {
  showTimeStamp?: boolean
  animation?: Animation
  actions?: React.ReactNode
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  role,
  content,
  createdAt,
  showTimeStamp = false,
  animation = "scale",
  actions,
  experimental_attachments,
  toolInvocations,
  parts,
  isStreaming = false,
  cancelled = false,
}) => {
  const files = useMemo(() => {
    return experimental_attachments?.map((attachment) => {
      const dataArray = dataUrlToUint8Array(attachment.url)
      const file = new File([dataArray], attachment.name ?? "Unknown", {
        type: attachment.contentType,
      })
      return file
    })
  }, [experimental_attachments])

  const isUser = role === "user"

  const formattedTime = createdAt?.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })

  if (isUser) {
    return (
      <div
        className={cn("flex flex-col", isUser ? "items-end" : "items-start")}
      >
        {files ? (
          <div className="mb-1 flex flex-wrap gap-2">
            {files.map((file, index) => {
              return <FilePreview file={file} key={index} />
            })}
          </div>
        ) : null}

        <div className={cn(chatBubbleVariants({ isUser, animation }))}>
          <MarkdownRenderer>{content}</MarkdownRenderer>
        </div>

        {cancelled && (
          <div className="mt-1.5 flex items-center gap-1.5 px-1 text-xs text-muted-foreground/70">
            <Ban className="h-3 w-3" />
            <span>Query cancelled</span>
          </div>
        )}

        {showTimeStamp && createdAt ? (
          <time
            dateTime={createdAt.toISOString()}
            className={cn(
              "mt-1 block px-1 text-xs opacity-50",
              animation !== "none" && "duration-500 animate-in fade-in-0"
            )}
          >
            {formattedTime}
          </time>
        ) : null}
      </div>
    )
  }

  if (parts && parts.length > 0) {
    return parts.map((part, index) => {
      if (part.type === "text") {
        return (
          <div
            className={cn(
              "flex flex-col",
              isUser ? "items-end" : "items-start"
            )}
            key={`text-${index}`}
          >
            <div className={cn(chatBubbleVariants({ isUser, animation }))}>
              <MarkdownRenderer>{part.text}</MarkdownRenderer>
              {isStreaming && !isUser && (
                <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-current rounded-full animate-pulse"></div>
                    <div className="w-2 h-2 bg-current rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-current rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                  <span>Streaming...</span>
                </div>
              )}
              {actions ? (
                <div className="absolute -bottom-4 right-2 flex space-x-1 rounded-lg border bg-background p-1 text-foreground opacity-0 transition-opacity group-hover/message:opacity-100">
                  {actions}
                </div>
              ) : null}
            </div>

            {showTimeStamp && createdAt ? (
              <time
                dateTime={createdAt.toISOString()}
                className={cn(
                  "mt-1 block px-1 text-xs opacity-50",
                  animation !== "none" && "duration-500 animate-in fade-in-0"
                )}
              >
                {formattedTime}
              </time>
            ) : null}
          </div>
        )
      } else if (part.type === "reasoning") {
        return <ReasoningBlock key={`reasoning-${index}`} part={part} />
      } else if (part.type === "tool-invocation") {
        return (
          <ToolCall
            key={`tool-${index}`}
            toolInvocations={[part.toolInvocation]}
          />
        )
      }
      return null
    })
  }

  if (toolInvocations && toolInvocations.length > 0) {
    return <ToolCall toolInvocations={toolInvocations} />
  }

  return (
    <div className={cn("flex flex-col", isUser ? "items-end" : "items-start")}>
      <div className={cn(chatBubbleVariants({ isUser, animation }))}>
        <MarkdownRenderer>{content}</MarkdownRenderer>
        {isStreaming && !isUser && (
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-current rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-current rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-2 h-2 bg-current rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
            </div>
            <span>Streaming...</span>
          </div>
        )}
        {actions ? (
          <div className="absolute -bottom-4 right-2 flex space-x-1 rounded-lg border bg-background p-1 text-foreground opacity-0 transition-opacity group-hover/message:opacity-100">
            {actions}
          </div>
        ) : null}
      </div>

      {showTimeStamp && createdAt ? (
        <time
          dateTime={createdAt.toISOString()}
          className={cn(
            "mt-1 block px-1 text-xs opacity-50",
            animation !== "none" && "duration-500 animate-in fade-in-0"
          )}
        >
          {formattedTime}
        </time>
      ) : null}
    </div>
  )
}

function dataUrlToUint8Array(data: string) {
  const base64 = data.split(",")[1]
  const buf = Buffer.from(base64, "base64")
  return new Uint8Array(buf)
}

// Helper function to parse thinking text and apply formatting
const parseThinkingText = (text: string): string => {
  // Clean up :: patterns and replace **text** with emphasized spans
  return text
    // Remove all :: patterns first
    .replace(/\s*::\s*/g, ': ')
    .replace(/::$/g, ':')
    .replace(/^::\s*/g, '')
    .replace(/\s*::$/g, '')
    .replace(/::+/g, ':')
    // Then apply bold formatting
    .replace(
      /\*\*(.+?)\*\*/g,
      '<span class="text-gray-700 dark:text-gray-300 font-medium">$1</span>'
    )
}

// Simplified thinking section component with clean UI
export const ThinkingSection = ({ 
  content, 
  isOpen, 
  onToggle, 
  isProcessing = false
}: { 
  content: string
  isOpen: boolean
  onToggle: (open: boolean) => void
  isProcessing?: boolean
}) => {
  // Parse the content for formatting
  const parsedContent = React.useMemo(() => parseThinkingText(content), [content])
  
  // Calculate basic metrics for display
  const lines = content.split('\n').length
  const words = content.split(' ').length
  const estimatedReadingTime = Math.ceil(words / 200) // 200 words per minute
  
  return (
    <></>
    // <div className="mb-2 flex flex-col items-start w-full max-w-4xl">
    //   <Collapsible
    //     open={isOpen}
    //     onOpenChange={onToggle}
    //     className="group w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50/50 to-gray-100/30 dark:from-gray-900/30 dark:to-gray-800/20 hover:from-gray-100/60 hover:to-gray-200/40 dark:hover:from-gray-800/40 dark:hover:to-gray-700/30 transition-all duration-300"
    //   >
    //     <CollapsibleTrigger asChild>
    //       <button className="w-full flex items-center justify-between px-3 py-2 text-left cursor-pointer hover:bg-gray-100/50 dark:hover:bg-gray-700/30 transition-colors">
    //         <div className="flex items-center gap-2.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors">
    //           <ChevronRight className="h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
    //           {isProcessing && (
    //             <div className="relative">
    //               <div className="w-3 h-3 border-2 border-gray-300 dark:border-gray-600 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin"></div>
    //               <div className="absolute inset-0 w-3 h-3 border-2 border-transparent border-t-indigo-400/50 dark:border-t-indigo-300/50 rounded-full animate-ping"></div>
    //             </div>
    //           )}
    //           {!isProcessing && <BrainCircuit className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
    //           <span className="font-medium">
    //             {isProcessing ? 'AI thinking...' : 'View thinking process'}
    //           </span>
    //         </div>
            
    //         {/* Thinking quality indicator */}
    //         {/* {!isProcessing && content.length > 0 && (
    //           <div className="flex items-center gap-1">
    //             {content.length > 2000 && <div className="w-2 h-2 bg-green-500 rounded-full" title="Detailed analysis" />}
    //             {content.length > 1000 && content.length <= 2000 && <div className="w-2 h-2 bg-yellow-500 rounded-full" title="Moderate analysis" />}
    //             {content.length <= 1000 && <div className="w-2 h-2 bg-blue-500 rounded-full" title="Quick analysis" />}
    //           </div>
    //         )} */}
    //       </button>
    //     </CollapsibleTrigger>
        
    //     <CollapsibleContent forceMount>
    //       <motion.div
    //         initial={false}
    //         animate={isOpen ? "open" : "closed"}
    //         variants={{
    //           open: { height: "auto", opacity: 1, scale: 1 },
    //           closed: { height: 0, opacity: 0, scale: 0.98 },
    //         }}
    //         transition={{ duration: 0.4, ease: [0.04, 0.62, 0.23, 0.98] }}
    //         className="border-t border-gray-200 dark:border-gray-700"
    //       >
    //         <div className="p-3 bg-gradient-to-br from-gray-50 to-gray-100/50 dark:from-gray-900/50 dark:to-gray-800/30">
    //           <div 
    //             className="whitespace-pre-wrap text-xs font-mono italic text-gray-600 dark:text-gray-400 leading-tight max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600"
    //             dangerouslySetInnerHTML={{ __html: parsedContent }}
    //           />
    //         </div>
    //       </motion.div>
    //     </CollapsibleContent>
    //   </Collapsible>
    // </div>
  )
}

const ReasoningBlock = ({ part }: { part: ReasoningPart }) => {
  const [isOpen, setIsOpen] = useState(false) // Collapsed by default like Gemini

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] }}
    >
      <ThinkingSection
        content={part.reasoning}
        isOpen={isOpen}
        onToggle={setIsOpen}
        isProcessing={false}
      />
    </motion.div>
  )
}

function ToolCall({
  toolInvocations,
}: Pick<ChatMessageProps, "toolInvocations">) {
  if (!toolInvocations?.length) return null

  return (
    <div className="flex flex-col items-start gap-2">
      {toolInvocations.map((invocation, index) => {
        const isCancelled =
          invocation.state === "result" &&
          invocation.result.__cancelled === true

        if (isCancelled) {
          return (
            <div
              key={index}
              className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm text-muted-foreground"
            >
              <Ban className="h-4 w-4" />
              <span>
                Cancelled{" "}
                <span className="font-mono">
                  {"`"}
                  {invocation.toolName}
                  {"`"}
                </span>
              </span>
            </div>
          )
        }

        switch (invocation.state) {
          case "partial-call":
          case "call":
            return (
              <div
                key={index}
                className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm text-muted-foreground"
              >
                <Terminal className="h-4 w-4" />
                <span>
                  Calling{" "}
                  <span className="font-mono">
                    {"`"}
                    {invocation.toolName}
                    {"`"}
                  </span>
                  ...
                </span>
                <Loader2 className="h-3 w-3 animate-spin" />
              </div>
            )
          case "result":
            return (
              <div
                key={index}
                className="flex flex-col gap-1.5 rounded-lg border bg-muted/50 px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Code2 className="h-4 w-4" />
                  <span>
                    Result from{" "}
                    <span className="font-mono">
                      {"`"}
                      {invocation.toolName}
                      {"`"}
                    </span>
                  </span>
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap text-foreground">
                  {JSON.stringify(invocation.result, null, 2)}
                </pre>
              </div>
            )
          default:
            return null
        }
      })}
    </div>
  )
}
