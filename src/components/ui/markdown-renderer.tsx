import React, { Suspense } from "react"
import Markdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { cn } from "@/lib/utils"
import { CopyButton } from "@/components/ui/copy-button"
import { ErrorBoundary } from "@/components/ui/error-boundary"
import { EditableChartWrapper } from "@/components/charts/editable-chart-wrapper"
import type { AnalyticsChartItem, ChartData } from "@/api/agent/ama.types"

const VALID_CHART_TYPES = new Set(["bar", "pie"])

/**
 * Attempt to parse and normalize a raw JSON object into a valid AnalyticsChartItem.
 * Returns null if the data is not salvageable — caller should fall through to
 * rendering the raw JSON as a code block instead of showing a broken chart.
 */
function parseChartJson(raw: string): AnalyticsChartItem | null {
  let parsed: any
  try {
    parsed = JSON.parse(raw.trim())
  } catch {
    return null
  }

  // Top-level shape: must be an object with title (string) and type (known chart type)
  if (
    parsed == null ||
    typeof parsed !== "object" ||
    Array.isArray(parsed) ||
    typeof parsed.title !== "string" ||
    !parsed.title.trim() ||
    !VALID_CHART_TYPES.has(parsed.type)
  ) {
    return null
  }

  // Normalise the chart data sub-object.
  // LLMs sometimes use "chartData" or place labels/data/colors at the top level.
  let d: any = parsed.data
  if (d == null || typeof d !== "object" || Array.isArray(d)) {
    d = parsed.chartData
  }
  if (d == null || typeof d !== "object" || Array.isArray(d)) {
    // Maybe the LLM flattened everything to the top level
    if (Array.isArray(parsed.labels) && Array.isArray(parsed.values ?? parsed.data)) {
      d = { labels: parsed.labels, data: parsed.values ?? parsed.data, colors: parsed.colors }
    }
  }
  if (d == null || typeof d !== "object" || Array.isArray(d)) {
    return null
  }

  // Handle Chart.js format: { labels: [...], datasets: [{ data: [...], backgroundColor: [...] }] }
  if (Array.isArray(d.datasets) && d.datasets.length > 0 && !Array.isArray(d.data)) {
    const ds = d.datasets[0]
    if (ds && typeof ds === "object") {
      d = {
        labels: d.labels,
        data: ds.data ?? ds.values,
        colors: ds.backgroundColor ?? ds.colors ?? ds.borderColor,
        total: d.total,
      }
    }
  }

  // Common LLM mistake: "values" instead of "data" inside the data object
  const numericData: unknown = d.data ?? d.values
  const labels: unknown = d.labels
  const colors: unknown = d.colors

  // labels and numeric data must be non-empty arrays of the same length
  if (
    !Array.isArray(labels) ||
    !Array.isArray(numericData) ||
    labels.length === 0 ||
    numericData.length === 0 ||
    labels.length !== numericData.length
  ) {
    return null
  }

  // Coerce all label values to strings, all data values to numbers
  const safeLabels = labels.map((l: unknown) => String(l ?? ""))
  const safeData = numericData.map((v: unknown) => {
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
  })

  // Colors: use provided array (padded/trimmed to match length), or generate defaults
  const DEFAULT_COLORS = [
    "#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#8b5cf6",
    "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#06b6d4",
  ]
  let safeColors: string[]
  if (Array.isArray(colors) && colors.length > 0) {
    safeColors = safeLabels.map(
      (_, i) => typeof colors[i] === "string" ? colors[i] : DEFAULT_COLORS[i % DEFAULT_COLORS.length]
    )
  } else {
    safeColors = safeLabels.map((_, i) => DEFAULT_COLORS[i % DEFAULT_COLORS.length])
  }

  const chartData: ChartData = {
    labels: safeLabels,
    data: safeData,
    colors: safeColors,
    total: typeof d.total === "number" && Number.isFinite(d.total)
      ? d.total
      : safeData.reduce((a: number, b: number) => a + b, 0),
  }

  return {
    title: parsed.title.trim(),
    type: parsed.type as "bar" | "pie",
    data: chartData,
  }
}

interface MarkdownRendererProps {
  children: string
}

export function MarkdownRenderer({ children }: MarkdownRendererProps) {
  const cleanedContent = children.replace(/::/g, ':');

  return (
    <ErrorBoundary level='component' name='Message content'>
      <div className="space-y-3">
        <Markdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
          {cleanedContent}
        </Markdown>
      </div>
    </ErrorBoundary>
  )
}

interface HighlightedPre extends React.HTMLAttributes<HTMLPreElement> {
  children: string
  language: string
}

const HighlightedPre = React.memo(
  async ({ children, language, ...props }: HighlightedPre) => {
    const { codeToTokens, bundledLanguages } = await import("shiki")

    if (!(language in bundledLanguages)) {
      return <pre {...props}>{children}</pre>
    }

    const { tokens } = await codeToTokens(children, {
      lang: language as keyof typeof bundledLanguages,
      defaultColor: false,
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
    })

    return (
      <pre {...props}>
        <code>
          {tokens.map((line, lineIndex) => (
            <>
              <span key={lineIndex}>
                {line.map((token, tokenIndex) => {
                  const style =
                    typeof token.htmlStyle === "string"
                      ? undefined
                      : token.htmlStyle

                  return (
                    <span
                      key={tokenIndex}
                      className="text-shiki-light bg-shiki-light-bg dark:text-shiki-dark dark:bg-shiki-dark-bg"
                      style={style}
                    >
                      {token.content}
                    </span>
                  )
                })}
              </span>
              {lineIndex !== tokens.length - 1 && "\n"}
            </>
          ))}
        </code>
      </pre>
    )
  }
)
HighlightedPre.displayName = "HighlightedCode"

interface CodeBlockProps extends React.HTMLAttributes<HTMLPreElement> {
  children: React.ReactNode
  className?: string
  language: string
}

const CodeBlock = ({
  children,
  className,
  language,
  ...restProps
}: CodeBlockProps) => {
  const code =
    typeof children === "string"
      ? children
      : childrenTakeAllStringContents(children)

  const preClass = cn(
    "overflow-x-scroll rounded-md border bg-background/50 p-4 font-mono text-sm [scrollbar-width:none]",
    className
  )

  return (
    <div className="group/code relative mb-4">
      <ErrorBoundary
        level='component'
        name='Code block'
        fallback={
          <pre className={preClass} {...restProps}>
            {children}
          </pre>
        }
      >
        <Suspense
          fallback={
            <pre className={preClass} {...restProps}>
              {children}
            </pre>
          }
        >
          <HighlightedPre language={language} className={preClass}>
            {code}
          </HighlightedPre>
        </Suspense>
      </ErrorBoundary>

      <div className="invisible absolute right-2 top-2 flex space-x-1 rounded-lg p-1 opacity-0 transition-all duration-200 group-hover/code:visible group-hover/code:opacity-100">
        <CopyButton content={code} copyMessage="Copied code to clipboard" />
      </div>
    </div>
  )
}

function childrenTakeAllStringContents(element: any): string {
  if (typeof element === "string") {
    return element
  }

  if (element?.props?.children) {
    let children = element.props.children

    if (Array.isArray(children)) {
      return children
        .map((child) => childrenTakeAllStringContents(child))
        .join("")
    } else {
      return childrenTakeAllStringContents(children)
    }
  }

  return ""
}

const COMPONENTS = {
  h1: withClass("h1", "text-2xl font-semibold"),
  h2: withClass("h2", "font-semibold text-xl"),
  h3: withClass("h3", "font-semibold text-lg"),
  h4: withClass("h4", "font-semibold text-base"),
  h5: withClass("h5", "font-medium"),
  strong: withClass("strong", "font-semibold"),
  a: withClass("a", "text-primary underline underline-offset-2"),
  blockquote: withClass("blockquote", "border-l-2 border-primary pl-4"),
  code: ({ children, className, node, ...rest }: any) => {
    const match = /language-(\w+)/.exec(className || "")

    // Inline chart fence: parse JSON and render EditableChartWrapper
    if (match?.[1] === "chart") {
      const raw = typeof children === "string"
        ? children
        : childrenTakeAllStringContents(children)
      const chart = parseChartJson(raw)
      if (chart) {
        return (
          <ErrorBoundary level="component" name={chart.title}>
            <div className="my-4 h-[380px]">
              <EditableChartWrapper chart={chart} />
            </div>
          </ErrorBoundary>
        )
      }
      // Fall through to render as regular code block
    }

    return match ? (
      <CodeBlock className={className} language={match[1]} {...rest}>
        {children}
      </CodeBlock>
    ) : (
      <code
        className={cn(
          "font-mono [:not(pre)>&]:rounded-md [:not(pre)>&]:bg-background/50 [:not(pre)>&]:px-1 [:not(pre)>&]:py-0.5"
        )}
        {...rest}
      >
        {children}
      </code>
    )
  },
  pre: ({ children }: any) => children,
  ol: withClass("ol", "list-decimal space-y-2 pl-6"),
  ul: withClass("ul", "list-disc space-y-2 pl-6"),
  li: withClass("li", "my-1.5"),
  table: withClass(
    "table",
    "w-full border-collapse overflow-y-auto rounded-md border border-foreground/20"
  ),
  th: withClass(
    "th",
    "border border-foreground/20 px-4 py-2 text-left font-bold [&[align=center]]:text-center [&[align=right]]:text-right"
  ),
  td: withClass(
    "td",
    "border border-foreground/20 px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right"
  ),
  tr: withClass("tr", "m-0 border-t p-0 even:bg-muted"),
  p: withClass("p", "whitespace-pre-wrap"),
  hr: withClass("hr", "border-foreground/20"),
}

function withClass(Tag: keyof JSX.IntrinsicElements, classes: string) {
  const Component = ({ node, ...props }: any) => (
    <Tag className={classes} {...props} />
  )
  Component.displayName = Tag
  return Component
}

export default MarkdownRenderer
