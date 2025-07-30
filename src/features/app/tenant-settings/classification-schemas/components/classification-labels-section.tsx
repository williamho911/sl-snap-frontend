import { Plus, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import {
  useSchemaLabelsQuery,
  useCreateLabelMutation,
  useUpdateLabelMutation,
  useDeleteLabelMutation,
  GET_SCHEMA_LABELS_QUERY_KEY,
} from '@/api/classification-label'
import {
  TClassificationLabel,
  TClassificationLabelCreate,
} from '../schemas/classification-label.schema'
import { useClassificationLabelColumns } from './classification-label-columns'
import { ClassificationLabelsTable } from './classification-labels-table'
import { ClassificationLabelDialog } from './classification-label-dialog'
import { ClassificationLabelDeleteDialog } from './classification-label-delete-dialog'
import { useClassificationSchemaContext } from '../context/classification-schema-context'

interface ClassificationLabelsSectionProps {
  schemaId: string
}

export function ClassificationLabelsSection({ schemaId }: ClassificationLabelsSectionProps) {
  const queryClient = useQueryClient()
  const columns = useClassificationLabelColumns()
  
  const {
    showAddLabelDialog,
    setShowAddLabelDialog,
    editingLabel,
    setEditingLabel,
    deleteLabelId,
    setDeleteLabelId,
    showEditLabelDialog,
    setShowEditLabelDialog,
    showDeleteLabelDialog,
    setShowDeleteLabelDialog,
  } = useClassificationSchemaContext()

  // Queries
  const { 
    data: labels = [], 
    isPending: isLoadingLabels, 
    error: labelsError 
  } = useSchemaLabelsQuery(schemaId)

  // Mutations
  const createMutation = useCreateLabelMutation(schemaId, {
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Classification label created successfully',
      })
      queryClient.invalidateQueries({ queryKey: [GET_SCHEMA_LABELS_QUERY_KEY, schemaId] })
      setShowAddLabelDialog(false)
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to create label: ${error.message}`,
        variant: 'destructive',
      })
    },
  })

  const updateMutation = useUpdateLabelMutation(schemaId, {
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Classification label updated successfully',
      })
      queryClient.invalidateQueries({ queryKey: [GET_SCHEMA_LABELS_QUERY_KEY, schemaId] })
      setEditingLabel(null)
      setShowEditLabelDialog(false)
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update label: ${error.message}`,
        variant: 'destructive',
      })
    },
  })

  const deleteMutation = useDeleteLabelMutation({
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Classification label deleted successfully',
      })
      queryClient.invalidateQueries({ queryKey: [GET_SCHEMA_LABELS_QUERY_KEY, schemaId] })
      setDeleteLabelId(null)
      setShowDeleteLabelDialog(false)
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to delete label: ${error.message}`,
        variant: 'destructive',
      })
    },
  })

  // Handlers
  const handleCreate = (data: TClassificationLabelCreate) => {
    createMutation.mutate(data)
  }

  const handleUpdate = (data: TClassificationLabelCreate) => {
    if (!editingLabel) return
    updateMutation.mutate({
      id: editingLabel.id,
      ...data,
    })
  }

  const handleDelete = () => {
    if (!deleteLabelId) return
    deleteMutation.mutate({
      schemaId,
      labelId: deleteLabelId,
    })
  }

  if (isLoadingLabels) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
        <span className="ml-2 text-gray-500">Loading labels...</span>
      </div>
    )
  }

  if (labelsError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load classification labels: {labelsError.message}
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Classification Labels</h3>
          <p className="text-sm text-gray-600">
            Manage labels and keywords for this classification schema
          </p>
        </div>
        <Button onClick={() => setShowAddLabelDialog(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Label
        </Button>
      </div>

      {/* Labels Table */}
      {labels.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-gray-500 mb-4">No labels found</div>
          <p className="text-sm text-gray-400 mb-4">
            Add labels to categorize and organize your classification schema
          </p>
          <Button onClick={() => setShowAddLabelDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add First Label
          </Button>
        </div>
      ) : (
        <ClassificationLabelsTable
          data={labels}
          columns={columns}
        />
      )}

      {/* Dialogs */}
      <ClassificationLabelDialog
        open={showAddLabelDialog}
        onOpenChange={setShowAddLabelDialog}
        onSubmit={handleCreate}
        isLoading={createMutation.isPending}
      />

      <ClassificationLabelDialog
        open={showEditLabelDialog}
        onOpenChange={setShowEditLabelDialog}
        onSubmit={handleUpdate}
        editingLabel={editingLabel}
        isLoading={updateMutation.isPending}
      />

      <ClassificationLabelDeleteDialog
        open={showDeleteLabelDialog}
        onOpenChange={setShowDeleteLabelDialog}
        onConfirm={handleDelete}
        label={labels.find(l => l.id === deleteLabelId) || null}
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}