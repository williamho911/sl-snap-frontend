import {useCustomField} from "@/features/app/settings/custom-fields/context/custom-field-context.tsx";
import {CustomFieldAddDialog} from "@/features/app/settings/custom-fields/components/custom-fields-action-dialog.tsx";

export function CustomFieldsDialogs() {
    const { open, setOpen, currentRow, setCurrentRow } = useCustomField()
    return (
        <>
            <CustomFieldAddDialog
                key='custom-field-add'
                open={open === 'add'}
                onOpenChange={() => setOpen('add')}
            />
        </>
    )
}
