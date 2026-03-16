import React from 'react'
import { Edit2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ClassifierItemCardProps {
  number: number
  name: string
  description: string
  exclusion?: string
  onEdit: () => void
  onDelete: () => void
}

export function ClassifierItemCard({
  number,
  name,
  description,
  exclusion,
  onEdit,
  onDelete,
}: ClassifierItemCardProps) {
  return (
    <div className="border border-gray-200 rounded p-3 hover:border-gray-300 transition-colors bg-white">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
          <span className="text-xs font-medium text-gray-600">{number}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 text-sm mb-0.5">{name}</h4>
          <p className="text-xs text-gray-600 line-clamp-1">{description}</p>
          {exclusion && (
            <p className="text-xs text-amber-600 line-clamp-1 mt-0.5">Excludes: {exclusion}</p>
          )}
        </div>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onEdit}
            className="h-7 w-7 p-0"
          >
            <Edit2 className="w-3.5 h-3.5 text-gray-500" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
