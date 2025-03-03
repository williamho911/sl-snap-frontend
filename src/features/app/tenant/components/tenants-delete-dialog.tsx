import {Tenant} from "@/features/app/tenant/data/schema.ts";
import {useState} from "react";
import {ConfirmDialog} from "@/components/confirm-dialog.tsx";
import { IconAlertTriangle } from '@tabler/icons-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {useQueryClient} from "@tanstack/react-query";
import {GET_TENANT_LIST_QUERY_KEY, useTenantDeletionMutation} from "@/api/tenant";

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    currentRow: Tenant
}

export function TenantsDeleteDialog({ open, onOpenChange, currentRow }: Props) {
    const queryClient = useQueryClient()
    const [value, setValue] = useState('')

    const { mutateAsync } = useTenantDeletionMutation({
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: [GET_TENANT_LIST_QUERY_KEY],
            })
        },
    })

    const handleDelete = async () => {
        if (value.trim() !== currentRow.name) return

        await mutateAsync(currentRow.id);
        onOpenChange(false)
    }

    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            handleConfirm={handleDelete}
            disabled={value.trim() !== currentRow.name}
            title={
                <span className='text-destructive'>
          <IconAlertTriangle
              className='mr-1 inline-block stroke-destructive'
              size={18}
          />{' '}
                    Delete Tenant
        </span>
            }
            desc={
                <div className='space-y-4'>
                    <p className='mb-2'>
                        Are you sure you want to delete{' '}
                        <span className='font-bold'>{currentRow.name}</span>?
                        <br />
                        This action will permanently remove{' '}
                        <span className='font-bold'>
                            {currentRow.name.toUpperCase()}
                        </span>{' '}
                        from the system. This cannot be undone.
                    </p>

                    <Label className='my-2'>
                        Tenant:
                        <Input
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            placeholder='Enter tenant to confirm deletion.'
                        />
                    </Label>

                    <Alert variant='destructive'>
                        <AlertTitle>Warning!</AlertTitle>
                        <AlertDescription>
                            Please be carefull, this operation can not be rolled back.
                        </AlertDescription>
                    </Alert>
                </div>
            }
            confirmText='Delete'
            destructive
        />
    )
}
