import {useUsers} from "@/features/app/user/context/users-context.tsx";
import {useStore} from "@/store";
import {USER_ROLES} from "@/api/user";
import {Button} from "@/components/ui/button.tsx";
import {IconMailPlus} from "@tabler/icons-react";
import {useCustomField} from "@/features/app/settings/custom-fields/context/custom-field-context.tsx";

export function CustomFieldsPrimaryButtons() {
    const { setOpen } = useCustomField()
    const { user, tenant } = useStore.getState()
    const hideInviteButton =
        user?.role === USER_ROLES.admin && tenant?.slug === 'cmrs'

    return (
        <div className='flex gap-2'>
            {!hideInviteButton && (
                <Button
                    variant='outline'
                    className='space-x-1'
                    onClick={() => setOpen('add')}
                >
                    <span>Create Custom Field</span> <IconMailPlus size={18} />
                </Button>
            )}
        </div>
    )
}
