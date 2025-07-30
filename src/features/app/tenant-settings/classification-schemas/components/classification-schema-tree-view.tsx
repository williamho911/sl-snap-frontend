import React, { useState } from 'react'
import { Loader2, AlertCircle, Plus } from 'lucide-react'
import { useClassificationSchemaTreeQuery } from '@/api/classification-schema'
import { ClassificationSchemaTreeNode } from './classification-schema-tree-node'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useClassificationSchema } from '../context/classification-schema-context'

export function ClassificationSchemaTreeView() {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())
  const { setOpen, setCurrentRow } = useClassificationSchema()
  
  const { data: treeData, isPending, error, refetch } = useClassificationSchemaTreeQuery({
    staleTime: 0,
  })

  const handleToggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes)
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId)
    } else {
      newExpanded.add(nodeId)
    }
    setExpandedNodes(newExpanded)
  }

  const handleExpandAll = () => {
    if (!treeData?.roots) return
    
    const allNodeIds = new Set<string>()
    const collectNodeIds = (nodes: any[]) => {
      nodes.forEach(node => {
        allNodeIds.add(node.id)
        if (node.children?.length > 0) {
          collectNodeIds(node.children)
        }
      })
    }
    
    collectNodeIds(treeData.roots)
    setExpandedNodes(allNodeIds)
  }

  const handleCollapseAll = () => {
    setExpandedNodes(new Set())
  }

  const handleAddFirst = () => {
    setCurrentRow(null) // No parent for root level
    setOpen('add')
  }

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
        <span className="ml-2 text-gray-500">Loading tree...</span>
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load classification schema tree. 
          <Button 
            variant="outline" 
            size="sm" 
            className="ml-2"
            onClick={() => refetch()}
          >
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (!treeData?.roots || treeData.roots.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 mb-4">No classification schemas found</div>
        <p className="text-sm text-gray-400 mb-6">
          Create your first classification schema to get started
        </p>
        <Button 
          onClick={handleAddFirst}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Classification Schema
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Tree Content */}
      <div className="space-y-1">
        {treeData.roots.map((rootNode) => (
          <ClassificationSchemaTreeNode
            key={rootNode.id}
            node={rootNode}
            level={0}
            onToggle={handleToggleNode}
            expandedNodes={expandedNodes}
          />
        ))}
      </div>
    </div>
  )
}