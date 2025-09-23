import React from 'react'
import { useTypingEffect } from '@/hooks/use-typing-effect'

interface TypingTextProps {
  text: string
  speed?: number
  startDelay?: number
  enabled?: boolean
  children?: (props: {
    displayedText: string
    isTyping: boolean
    isComplete: boolean
    skipToEnd: () => void
  }) => React.ReactNode
  className?: string
  onComplete?: () => void
}

export function TypingText({
  text,
  speed = 30,
  startDelay = 0,
  enabled = true,
  children,
  className = '',
  onComplete
}: TypingTextProps) {
  const { displayedText, isTyping, isComplete, skipToEnd } = useTypingEffect({
    text,
    speed,
    startDelay,
    enabled
  })

  // Call onComplete when typing finishes
  React.useEffect(() => {
    if (isComplete && onComplete) {
      onComplete()
    }
  }, [isComplete, onComplete])

  if (children) {
    return (
      <>
        {children({
          displayedText,
          isTyping,
          isComplete,
          skipToEnd
        })}
      </>
    )
  }

  return (
    <span className={className} onClick={skipToEnd}>
      {displayedText}
      {isTyping && (
        <span className="inline-block w-2 h-5 ml-1 bg-gray-600 dark:bg-gray-300 animate-pulse">
          |
        </span>
      )}
    </span>
  )
}

export default TypingText