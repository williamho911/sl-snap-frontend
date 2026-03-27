import React, { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { ChartData } from '@/api/agent'
import { ErrorBoundary } from '@/components/ui/error-boundary'

interface ChartCardProps {
  title: string
  type: 'bar' | 'pie'
  chartData: ChartData
  loading?: boolean
  error?: string
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  type,
  chartData,
  loading,
  error,
}) => {
  const data = useMemo(() => {
    if (!chartData?.labels || !chartData?.data || !chartData?.colors) return []
    if (type === 'pie') {
      return chartData.labels.map((label, index) => ({
        name: label,
        value: chartData.data[index],
        color: chartData.colors[index],
      }))
    } else {
      return chartData.labels.map((label, index) => ({
        name: label.length > 20 ? label.substring(0, 17) + '...' : label,
        fullName: label,
        value: chartData.data[index],
        color: chartData.colors[index],
      }))
    }
  }, [chartData, type])

  // Calculate legend height based on number of items for pie charts
  const legendHeight = useMemo(() => {
    if (type !== 'pie') return 40
    const itemCount = data.length
    // Base height + extra space for each item beyond 5
    return Math.max(40, 30 + Math.ceil(itemCount / 3) * 12)
  }, [type, data.length])

  // Use the sum of displayed values so the tooltip % matches the visual segment sizes
  const displayedTotal = useMemo(
    () => data.reduce((sum, item) => sum + (item.value ?? 0), 0),
    [data],
  )

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length && payload[0]) {
      const entry = payload[0]
      const data = entry.payload
      const value = entry.value
      if (data == null || value == null) return null

      const total = displayedTotal
      const percentage =
        total && total > 0 ? ((value / total) * 100).toFixed(1) : '0'

      return (
        <div className='bg-white dark:bg-gray-800 p-2 border border-gray-200 dark:border-gray-700 rounded-md shadow-md'>
          <p className='text-xs font-medium text-gray-900 dark:text-gray-100'>
            {type === 'pie' ? data.name : data.fullName || data.name}
          </p>
          <p className='text-xs text-gray-600 dark:text-gray-400'>
            Count: {value} ({percentage}%)
          </p>
        </div>
      )
    }
    return null
  }

  if (loading) {
    return (
      <div className='bg-white dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm min-h-[320px] flex items-center justify-center'>
        <div className='flex items-center gap-2'>
          <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500'></div>
          <span className='text-sm text-gray-600 dark:text-gray-400'>
            Loading {title.toLowerCase()}...
          </span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className='bg-white dark:bg-gray-900 rounded-lg p-4 border border-red-200 dark:border-red-800 shadow-sm min-h-[320px] flex items-center justify-center'>
        <div className='text-center'>
          <div className='text-red-500 dark:text-red-400 mb-2 text-lg'>⚠️</div>
          <h3 className='text-sm font-medium text-gray-900 dark:text-gray-100 mb-1'>
            {title}
          </h3>
          <p className='text-xs text-red-600 dark:text-red-400'>{error}</p>
        </div>
      </div>
    )
  }

  if (!chartData?.data?.length) {
    return (
      <div className='bg-white dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm min-h-[320px] flex items-center justify-center'>
        <div className='text-center'>
          <div className='text-gray-400 mb-2 text-lg'>📊</div>
          <h3 className='text-sm font-medium text-gray-900 dark:text-gray-100 mb-1'>
            {title}
          </h3>
          <p className='text-xs text-red-500'>No data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className='bg-white dark:bg-gray-900 rounded-lg p-3 sm:p-4 border border-gray-200 dark:border-gray-700 shadow-sm h-full min-h-[300px] sm:min-h-[340px] flex flex-col'>
      <h3 className='text-sm font-medium text-gray-900 dark:text-gray-100 text-center mb-2 sm:mb-3'>
        {title}
      </h3>

      <div className='flex-1'>
        <ResponsiveContainer width='100%' height='100%'>
          {type === 'bar' ? (
            <BarChart
              data={data}
              margin={{ top: 5, right: 10, left: 10, bottom: 40 }}
            >
              <CartesianGrid
                strokeDasharray='2 2'
                stroke='#e5e7eb'
                opacity={0.5}
                strokeWidth={1}
              />
              <XAxis
                dataKey='name'
                angle={-45}
                textAnchor='end'
                height={60}
                interval={0}
                fontSize={10}
                stroke='#6b7280'
                tickLine={false}
                axisLine={{ stroke: '#d1d5db', strokeWidth: 1 }}
              />
              <YAxis
                stroke='#6b7280'
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: '#d1d5db', strokeWidth: 1 }}
                width={40}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey='value'
                radius={[2, 2, 0, 0]}
                maxBarSize={40}
                strokeWidth={0}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <PieChart>
              <Pie
                data={data}
                cx='50%'
                cy={data.length > 6 ? '40%' : '45%'}
                outerRadius={data.length > 6 ? 65 : 70}
                innerRadius={data.length > 6 ? 20 : 25}
                paddingAngle={1}
                dataKey='value'
                strokeWidth={0}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign='bottom'
                height={legendHeight}
                wrapperStyle={{
                  fontSize: '9px',
                  paddingTop: '8px',
                  lineHeight: '1.2',
                }}
                formatter={(value) =>
                  value.length > 18 ? value.substring(0, 15) + '...' : value
                }
              />
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}

interface DatasetChartsProps {
  sentimentData: ChartData
  categoryData: ChartData
  productData: ChartData
  totalRows: number
  loading?: boolean
  error?: string
}

export const DatasetCharts: React.FC<DatasetChartsProps> = ({
  sentimentData,
  categoryData,
  productData,
  totalRows,
  loading,
  error,
}) => {
  if (error) {
    return (
      <div className='bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6'>
        <div className='flex items-center gap-3'>
          <div className='text-red-500'>⚠️</div>
          <div>
            <h3 className='font-medium text-red-900 dark:text-red-100'>
              Error Loading Charts
            </h3>
            <p className='text-sm text-red-700 dark:text-red-300 mt-1'>
              {error}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='space-y-4'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h2 className='text-lg font-medium text-gray-900 dark:text-gray-100'>
            Dataset Overview
          </h2>
          {totalRows > 0 && (
            <p className='text-xs text-gray-600 dark:text-gray-400 mt-1'>
              {totalRows.toLocaleString()} rows available for analysis.
            </p>
          )}
          {totalRows === 0 && (
            <p className='text-xs text-red-500 mt-1'>
              No data available. Please adjust your filters.
            </p>
          )}
        </div>
      </div>

      {/* Charts Grid - Responsive: 1 col on mobile, 2 cols on medium (768px+), 3 cols on wide screens (1201px+) */}
      <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 3-charts:grid-cols-3 gap-3 sm:gap-4'>
        <ErrorBoundary level='component' name='Sentiment chart'>
          <ChartCard
            title='Sentiment Distribution'
            type='bar'
            chartData={sentimentData}
            loading={loading}
            error={error}
          />
        </ErrorBoundary>
        <ErrorBoundary level='component' name='Categories chart'>
          <ChartCard
            title='Top Categories'
            type='pie'
            chartData={categoryData}
            loading={loading}
            error={error}
          />
        </ErrorBoundary>
        <ErrorBoundary level='component' name='Products chart'>
          <ChartCard
            title='Top Products'
            type='pie'
            chartData={productData}
            loading={loading}
            error={error}
          />
        </ErrorBoundary>
      </div>
    </div>
  )
}

export default DatasetCharts
