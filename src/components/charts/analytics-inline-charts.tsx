import React from 'react'
import { ChartCard } from '@/components/charts/dataset-charts'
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
          <ChartCard
            title={chart.title}
            type={chart.type}
            chartData={chart.data}
          />
        </ErrorBoundary>
      ))}
    </div>
  )
}

export default AnalyticsInlineCharts
