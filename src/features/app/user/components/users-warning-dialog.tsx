import {User} from "@/features/app/user/data/schema.ts";
import {useState} from "react";
import {ConfirmDialog} from "@/components/confirm-dialog.tsx";
import {IconAlertTriangle} from "@tabler/icons-react";
import {Label} from "@/components/ui/label.tsx";
import {Input} from "@/components/ui/input.tsx";
import {Alert, AlertDescription, AlertTitle} from "@/components/ui/alert.tsx";

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    currentRow: User
}

export function UsersWarningDialog({ open, onOpenChange, currentRow }: Props) {
    const [value, setValue] = useState('')

    return (
        <ConfirmDialog
            open={open}
            showConfirmBtn={false}
            onOpenChange={onOpenChange}
            title={
                <span className='text-destructive'>
          <IconAlertTriangle
              className='mr-1 inline-block stroke-destructive'
              size={18}
          />{' '}
                    Subscription Limit Reached
        </span>
            }
            desc={
                <div className='space-y-4'>
                    <p className='mb-2'>
                        You have reached a maximum number of{' '}user admins allowed for your subscription plan.
                    </p>
                    <br/>
                    <p className='mb-2'>Please upgrade your subscription plan.</p>
                </div>
            }
            confirmText='Close'
            destructive
        />
    )
}
