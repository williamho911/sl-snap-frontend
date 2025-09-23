import { useState, useEffect, useRef } from 'react'

interface UseTypingEffectOptions {
  text: string
  speed?: number
  startDelay?: number
  enabled?: boolean
}

export function useTypingEffect({
  text,
  speed = 30, // milliseconds per character (30ms is similar to ChatGPT)
  startDelay = 0,
  enabled = true
}: UseTypingEffectOptions) {
  const [displayedText, setDisplayedText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const timeoutRef = useRef<NodeJS.Timeout>()
  const indexRef = useRef(0)

  useEffect(() => {
    if (!enabled) {
      setDisplayedText(text)
      setIsComplete(true)
      setIsTyping(false)
      return
    }

    // Reset state when text changes
    setDisplayedText('')
    setIsComplete(false)
    setIsTyping(false)
    indexRef.current = 0

    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    if (!text) {
      setIsComplete(true)
      return
    }

    // Start typing after delay
    timeoutRef.current = setTimeout(() => {
      setIsTyping(true)
      typeNextCharacter()
    }, startDelay)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [text, speed, startDelay, enabled])

  const typeNextCharacter = () => {
    if (indexRef.current < text.length) {
      setDisplayedText(text.slice(0, indexRef.current + 1))
      indexRef.current += 1
      
      timeoutRef.current = setTimeout(typeNextCharacter, speed)
    } else {
      setIsTyping(false)
      setIsComplete(true)
    }
  }

  const skipToEnd = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setDisplayedText(text)
    setIsTyping(false)
    setIsComplete(true)
    indexRef.current = text.length
  }

  return {
    displayedText,
    isTyping,
    isComplete,
    skipToEnd
  }
}