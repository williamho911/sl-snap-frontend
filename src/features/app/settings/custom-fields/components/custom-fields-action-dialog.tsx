import * as React from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import {GET_PAGINATED_CUSTOM_FIELD_QUERY_KEY, useCustomFieldEditMutation} from "@/api/custom-field";

const formSchema = z
    .object({
        id: z.string().optional(),
        name: z
            .string()
            .min(1, { message: 'Field is required.' }),
        isEdit: z.boolean().optional()
    })

type CustomFieldForm = z.infer<typeof formSchema>

interface Props {
    currentRow?: { id: string, name: string }
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function CustomFieldAddDialog({ currentRow, open, onOpenChange }: Props) {
    const isEdit = !!currentRow
    const queryClient = useQueryClient()

    const { mutateAsync } = useCustomFieldEditMutation({
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: [GET_PAGINATED_CUSTOM_FIELD_QUERY_KEY],
            })
        },
    })
    const form = useForm<CustomFieldForm>({
        resolver: zodResolver(formSchema),
        defaultValues: isEdit
            ? {
                ...currentRow,
                isEdit,
            }
            : {
                name: '',
                isEdit,
            },
    })

    const onSubmit = async (values: CustomFieldForm) => {
        form.reset()
        // const payload: TUpdateUserRequestPayload = {
        //   role: values.role
        // }
        await mutateAsync({ ...values, id: currentRow?.id })
        onOpenChange(false)
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(state) => {
                form.reset()
                onOpenChange(state)
            }}
        >
            <DialogContent className='sm:max-w-lg'>
                <DialogHeader className='text-left'>
                    <DialogTitle>{isEdit ? 'Edit Custom Field' : 'Add New Custom Field'}</DialogTitle>
                    <DialogDescription>
                        {isEdit ? 'Update the custom field here. ' : 'Create new custom field here. '}
                        Click save when you&apos;re done.
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className='w-full pr-4 -mr-4 py-1'>
                    <Form {...form}>
                        <form
                            id='custom-field-form'
                            onSubmit={form.handleSubmit(onSubmit)}
                            className='space-y-4 p-0.5'
                        >
                            <FormField
                                control={form.control}
                                name='name'
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Field Name</FormLabel>
                                        <FormControl>
                                            <Input
                                                type='text'
                                                placeholder='eg: sequence no.'
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </form>
                    </Form>
                </ScrollArea>
                <DialogFooter>
                    <Button type='submit' form='custom-field-form'>
                        Save
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
