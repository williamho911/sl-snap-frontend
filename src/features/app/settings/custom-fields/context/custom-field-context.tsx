import React, {useState} from "react";
import {TCustomFieldListSchema} from "@/features/app/settings/custom-fields/schemas/custom-field-list.schema.ts";
import useDialogState from "@/hooks/use-dialog-state.tsx";

type CustomFieldDialogType = 'delete' | 'add'

interface CustomFieldContextType {
    open: CustomFieldDialogType | null
    setOpen: (str: CustomFieldDialogType | null) => void
    currentRow: TCustomFieldListSchema | null
    setCurrentRow: React.Dispatch<
        React.SetStateAction<TCustomFieldListSchema | null>
    >
}

interface Props {
    children: React.ReactNode
}

const CustomFieldContext = React.createContext<CustomFieldContextType | null>(null)

export default function CustomFieldProvider({ children }: Props) {
    const [open, setOpen] = useDialogState<CustomFieldDialogType>(null)
    const [currentRow, setCurrentRow] = useState<TCustomFieldListSchema | null>(null)

    return (
        <CustomFieldContext
            value={{ open, setOpen, currentRow, setCurrentRow }}
        >
            {children}
        </CustomFieldContext>
    )
}

export const useCustomField = () => {
    const customFieldContext = React.useContext(CustomFieldContext)

    if (!customFieldContext) {
        throw new Error('useCustomField has to be used within <CustomFieldContext>')
    }

    return customFieldContext
}
