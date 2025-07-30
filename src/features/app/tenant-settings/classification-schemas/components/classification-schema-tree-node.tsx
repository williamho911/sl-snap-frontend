import React, { useState } from 'react'
import { ChevronRight, ChevronDown, Plus, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TClassificationSchemaTreeNode } from '@/features/app/tenant-settings/classification-schemas/schemas/classification-schema-list.schema'
import { useClassificationSchema } from '@/features/app/tenant-settings/classification-schemas/context/classification-schema-context'

interface ClassificationSchemaTreeNodeProps {
  node: TClassificationSchemaTreeNode
  level?: number
  isExpanded?: boolean
  onToggle?: (nodeId: string) => void
  expandedNodes?: Set<string>
}

export function ClassificationSchemaTreeNode({
  node,
  level = 0,
  isExpanded = false,
  onToggle,
  expandedNodes = new Set(),
}: ClassificationSchemaTreeNodeProps) {
  const { setOpen, setCurrentRow, selectedItem, setSelectedItem } = useClassificationSchema()
  const [isNodeExpanded, setIsNodeExpanded] = useState(isExpanded)
  
  const hasChildren = node.children && node.children.length > 0
  const expanded = expandedNodes.has(node.id) || isNodeExpanded

  const handleToggle = () => {
    if (hasChildren) {
      if (onToggle) {
        onToggle(node.id)
      } else {
        setIsNodeExpanded(!isNodeExpanded)
      }
    }
  }


  const handleDelete = () => {
    setCurrentRow(node)
    setOpen('delete')
  }

  const handleAddChild = () => {
    setCurrentRow(node)
    setOpen('add-child')
  }

  const handleSelect = () => {
    setSelectedItem(node)
  }

  const isSelected = selectedItem?.id === node.id

  return (
    <div className="select-none">
      {/* Node Content */}
      <div
        className={cn(
          'flex items-center gap-2 py-2 px-3 hover:bg-gray-50 rounded-lg group cursor-pointer',
          level > 0 && 'ml-6'
        )}
        style={{ paddingLeft: `${level * 20 + 12}px` }}
        onClick={handleSelect}
      >
        {/* Expand/Collapse Button */}
        <Button
          variant="ghost"
          size="sm"
          className="h-4 w-4 p-0 hover:bg-gray-200"
          onClick={(e) => {
            e.stopPropagation()
            handleToggle()
          }}
          disabled={!hasChildren}
        >
          {hasChildren ? (
            expanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )
          ) : (
            <div className="h-3 w-3" />
          )}
        </Button>

        {/* Node Content */}
        <div className="flex-1 flex items-center gap-3 min-w-0">
          {/* Status Dot */}
          <div
            className={cn(
              'w-2 h-2 rounded-full flex-shrink-0',
              node.status ? 'bg-green-500' : 'bg-gray-400'
            )}
          />
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs font-mono px-1.5 py-0.5 text-slate-600 border-slate-300">
                {node.abbreviation}
              </Badge>
              <div className={cn(
                "text-sm truncate",
                isSelected 
                  ? "font-bold text-blue-600" 
                  : "font-medium text-gray-900"
              )}>
                {node.name}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div 
          className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {level < 2 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={handleAddChild}
              title="Add child"
            >
              <Plus className="h-3 w-3" />
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                <MoreHorizontal className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem 
                onClick={handleDelete}
                className="text-red-600 focus:text-red-600"
                disabled={hasChildren}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Children */}
      {hasChildren && expanded && (
        <div className="space-y-1">
          {node.children?.map((child) => (
            <ClassificationSchemaTreeNode
              key={child.id}
              node={child}
              level={level + 1}
              onToggle={onToggle}
              expandedNodes={expandedNodes}
            />
          ))}
        </div>
      )}
    </div>
  )
}