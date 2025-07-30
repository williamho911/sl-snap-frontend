import { useState } from 'react'
import { MoreHorizontal, Edit, Trash2, Tag } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TClassificationLabel } from '../schemas/classification-label.schema'

interface ClassificationLabelCardProps {
  label: TClassificationLabel
  onEdit: (label: TClassificationLabel) => void
  onDelete: (label: TClassificationLabel) => void
}

export function ClassificationLabelCard({
  label,
  onEdit,
  onDelete,
}: ClassificationLabelCardProps) {
  const [showAllKeywords, setShowAllKeywords] = useState(false)
  const maxVisibleKeywords = 3

  const displayedKeywords = showAllKeywords 
    ? label.keywordsList 
    : label.keywordsList.slice(0, maxVisibleKeywords)
  
  const hasMoreKeywords = label.keywordsList.length > maxVisibleKeywords

  return (
    <Card className="group hover:shadow-sm transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            {/* Header */}
            <div className="flex items-center gap-2 mb-2">
              <h4 className="font-medium text-sm text-gray-900 truncate">
                {label.name}
              </h4>
              <Badge 
                variant={label.status ? 'default' : 'secondary'}
                className="text-xs"
              >
                {label.status ? 'Active' : 'Inactive'}
              </Badge>
            </div>

            {/* Definition */}
            <p className="text-sm text-gray-600 mb-3 line-clamp-2">
              {label.definition}
            </p>

            {/* Keywords */}
            {label.keywordsList.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Tag className="h-3 w-3" />
                  <span>Keywords</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {displayedKeywords.map((keyword, index) => (
                    <Badge 
                      key={index} 
                      variant="outline" 
                      className="text-xs px-2 py-0.5"
                    >
                      {keyword}
                    </Badge>
                  ))}
                  {hasMoreKeywords && !showAllKeywords && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-xs text-blue-600 hover:text-blue-700"
                      onClick={() => setShowAllKeywords(true)}
                    >
                      +{label.keywordsList.length - maxVisibleKeywords} more
                    </Button>
                  )}
                  {showAllKeywords && hasMoreKeywords && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-xs text-blue-600 hover:text-blue-700"
                      onClick={() => setShowAllKeywords(false)}
                    >
                      Show less
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem 
                onClick={() => onEdit(label)}
                className="gap-2"
              >
                <Edit className="h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onDelete(label)}
                className="gap-2 text-red-600 focus:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  )
}