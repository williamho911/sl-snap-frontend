import React from 'react'
import { EditableChartWrapper } from '@/components/charts/editable-chart-wrapper'
import { ErrorBoundary } from '@/components/ui/error-boundary'
import type { AnalyticsChartItem } from '@/api/agent/ama.types'

interface AnalyticsInlineChartsProps {
  charts: AnalyticsChartItem[]
}

export const AnalyticsInlineCharts: React.FC<AnalyticsInlineChartsProps> = ({ charts }) => {
  if (!charts.length) return null
  return (
    <div className="my-3 grid grid-cols-1 md:grid-cols-2 gap-3">
      {charts.map((chart, index) => (
        <ErrorBoundary key={index} level="component" name={chart.title}>
          <div className="h-[380px]">
            <EditableChartWrapper chart={chart} />
          </div>
        </ErrorBoundary>
      ))}
    </div>
  )
}

export default AnalyticsInlineCharts
