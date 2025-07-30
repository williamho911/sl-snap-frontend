import { Main } from '@/components/layout/main.tsx'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { ClassificationSchemaDialogs } from '@/features/app/tenant-settings/classification-schemas/components/classification-schema-dialogs.tsx'
import { ClassificationSchemaTreeView } from '@/features/app/tenant-settings/classification-schemas/components/classification-schema-tree-view.tsx'
import { ClassificationSchemaDetailView } from '@/features/app/tenant-settings/classification-schemas/components/classification-schema-detail-view.tsx'
import ClassificationSchemaProvider from '@/features/app/tenant-settings/classification-schemas/context/classification-schema-context.tsx'
import { useClassificationSchema } from '@/features/app/tenant-settings/classification-schemas/context/classification-schema-context.tsx'

function ClassificationSchemasContent() {
  const { setOpen, setCurrentRow } = useClassificationSchema()

  const handleAddMainCategory = () => {
    setCurrentRow(null) // No parent for root level
    setOpen('add')
  }

  return (
    <Main>
      <div className='mb-4 flex items-center justify-between'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>Classification Schemas</h2>
          <p className='text-muted-foreground'>
            Manage your hierarchical classification schemas and classifier types.
          </p>
        </div>
        <Button
          onClick={handleAddMainCategory}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Main Category
        </Button>
      </div>
      
      {/* File Explorer Layout */}
      <div className="flex h-[calc(100vh-200px)] border rounded-lg overflow-hidden bg-white">
        {/* Left Panel - Tree View */}
        <div className="w-1/3 border-r bg-gray-50">
          <div className="p-4 border-b bg-white">
            <h3 className="font-semibold text-sm text-gray-700">Schema Tree</h3>
          </div>
          <div className="overflow-auto h-full">
            <ClassificationSchemaTreeView />
          </div>
        </div>
        
        {/* Right Panel - Detail View */}
        <div className="flex-1 flex flex-col">
          <ClassificationSchemaDetailView />
        </div>
      </div>
    </Main>
  )
}

export default function ClassificationSchemas() {
  return (
    <ClassificationSchemaProvider>
      <ClassificationSchemasContent />
      <ClassificationSchemaDialogs />
    </ClassificationSchemaProvider>
  )
}