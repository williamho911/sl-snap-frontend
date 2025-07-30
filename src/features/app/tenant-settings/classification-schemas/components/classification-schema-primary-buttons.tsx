import { IconPlus } from '@tabler/icons-react'
import { Button } from '@/components/ui/button.tsx'
import { useClassificationSchema } from '@/features/app/tenant-settings/classification-schemas/context/classification-schema-context.tsx'

export function ClassificationSchemaPrimaryButtons() {
  const { setOpen } = useClassificationSchema()

  return (
    <div className='flex gap-2'>
      <Button
        variant='outline'
        className='space-x-1'
        onClick={() => setOpen('add')}
      >
        <span>Add Classifier Type</span> <IconPlus size={18} />
      </Button>
    </div>
  )
}