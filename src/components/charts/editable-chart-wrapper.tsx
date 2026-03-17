import React, { useState, useRef, useCallback } from 'react'
import { Pencil, Check, Download, Undo2 } from 'lucide-react'
import { ChartCard } from './dataset-charts'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { ConfirmDialog } from '../confirm-dialog'
import type { AnalyticsChartItem } from '@/api/agent/ama.types'

interface EditableChartWrapperProps {
  chart: AnalyticsChartItem
}

export const EditableChartWrapper: React.FC<EditableChartWrapperProps> = ({ chart }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editedTitle, setEditedTitle] = useState<string | null>(null)
  const [editedLabels, setEditedLabels] = useState<string[] | null>(null)
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false)

  const displayTitle = editedTitle ?? chart.title
  const raw = chart.data ?? {}
  const chartDataSafe = {
    labels: raw.labels ?? [],
    data: raw.data ?? [],
    colors: raw.colors ?? [],
    total: raw.total ?? 0,
  }
  const displayData = editedLabels ? { ...chartDataSafe, labels: editedLabels } : chartDataSafe
  const hasEdits = editedTitle !== null || editedLabels !== null

  const handleRestore = useCallback(() => {
    setEditedTitle(null)
    setEditedLabels(null)
    setIsEditing(false)
  }, [])

  const handleLabelChange = useCallback(
    (index: number, value: string) => {
      const current = editedLabels ?? [...chartDataSafe.labels]
      const updated = [...current]
      updated[index] = value
      setEditedLabels(updated)
    },
    [editedLabels, chartDataSafe.labels]
  )

  const handleExportPng = useCallback(async () => {
    const container = containerRef.current
    if (!container) return

    const html2canvas = (await import('html2canvas')).default
    const canvas = await html2canvas(container, {
      backgroundColor: '#ffffff',
      scale: 2,
      logging: false,
      ignoreElements: (el) => el.hasAttribute('data-chart-toolbar'),
    })

    const filename =
      displayTitle.replace(/[^a-zA-Z0-9\s-]/g, '').trim().replace(/\s+/g, '_') || 'chart'
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.download = `${filename}.png`
      link.href = url
      link.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  }, [displayTitle])

  return (
    <div
      ref={containerRef}
      className="group/chart relative bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm h-full min-h-[300px] sm:min-h-[340px] flex flex-col my-2 overflow-hidden"
    >
      {/* Title row */}
      <div className="px-3 sm:px-4 pt-3 sm:pt-4 flex items-center gap-1 mb-2 sm:mb-3">
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <Input
              value={displayTitle}
              onChange={(e) => setEditedTitle(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') setIsEditing(false) }}
              className="text-sm font-medium text-center h-7"
              autoFocus
            />
          ) : (
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 text-center">
              {displayTitle}
            </h3>
          )}
        </div>
        {/* Hover toolbar */}
        <div
          data-chart-toolbar
          className="flex gap-0.5 opacity-0 group-hover/chart:opacity-100 focus-within:opacity-100 transition-opacity flex-shrink-0"
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setIsEditing((prev) => !prev)}
            title={isEditing ? 'Done editing' : 'Edit chart'}
          >
            {isEditing ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Pencil className="h-3.5 w-3.5" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleExportPng}
            title="Download as PNG"
          >
            <Download className="h-3.5 w-3.5" />
          </Button>
          {hasEdits && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setShowRestoreConfirm(true)}
              title="Restore original"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* ChartCard — hide its internal h3 title */}
      <div className="flex-1 min-h-0 [&_h3:first-of-type]:hidden">
        <ChartCard title={displayTitle} type={chart.type} chartData={displayData} />
      </div>

      {/* Label editor — overlays bottom of chart */}
      {isEditing && (
        <div className="absolute bottom-0 left-0 right-0 z-10 rounded-b-lg bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm border-t border-gray-200 dark:border-gray-700">
          <div className="px-3 sm:px-4 py-2 space-y-1.5 max-h-36 overflow-y-auto">
            <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Labels</p>
            {displayData.labels.map((label, i) => (
              <div key={i} className="flex items-center gap-2">
                <div
                  className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                  style={{ backgroundColor: displayData.colors[i] ?? '#d1d5db' }}
                />
                <Input
                  value={label}
                  onChange={(e) => handleLabelChange(i, e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') setIsEditing(false) }}
                  className="h-6 text-xs flex-1 bg-white/60 dark:bg-gray-800/60"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Restore confirmation dialog */}
      <ConfirmDialog
        open={showRestoreConfirm}
        onOpenChange={setShowRestoreConfirm}
        title="Restore original chart"
        desc="This will discard all your edits to the title and labels and restore the chart to its original state. This action cannot be undone."
        confirmText="Restore"
        destructive
        handleConfirm={() => {
          handleRestore()
          setShowRestoreConfirm(false)
        }}
      />
    </div>
  )
}
