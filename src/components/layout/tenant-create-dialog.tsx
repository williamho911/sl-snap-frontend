import {
    Dialog, DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Calendar } from '@/components/ui/calendar'
import { IconPlus, IconBuildingPlus} from "@tabler/icons-react";
import {z} from "zod";
import {
    Form,
    FormControl, FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {Button} from "@/components/ui/button";
import {GET_USER_TENANT_QUERY_KEY, TTenant, useCreateTenantMutation} from "@/api/tenant";
import {useQueryClient} from "@tanstack/react-query";
import {useState} from "react";
import {cn} from "@/utils";
import {format} from "date-fns";
import {CalendarIcon, CaretSortIcon, CheckIcon} from "@radix-ui/react-icons";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command'
import { useGetPlansQuery } from "@/api/subscription";

const minDate = new Date();
const maxDate = new Date();
minDate.setHours(0, 0, 0, 0);
maxDate.setHours(0, 0, 0, 0);
maxDate.setMonth(minDate.getMonth() + 12)


const languages = [
    { label: 'English', value: 'en' },
    { label: 'French', value: 'fr' },
    { label: 'German', value: 'de' },
    { label: 'Spanish', value: 'es' },
    { label: 'Portuguese', value: 'pt' },
    { label: 'Russian', value: 'ru' },
    { label: 'Japanese', value: 'ja' },
    { label: 'Korean', value: 'ko' },
    { label: 'Chinese', value: 'zh' },
] as const

const createTenantFormSchema = z
    .object({
        name: z
            .string()
            .min(2, { message: 'Name must be at least 3 character long' }),
        startDate: z
            .date({
                required_error: "Start date is required",
                invalid_type_error: "Start date must be a valid date"
            })
            .min(minDate, { message: "Start date cannot be earlier than today" })
            .max(maxDate, { message: "Not allowed" }),
        plan: z.string({
            required_error: 'Please select a plan.',
        }),
    })

type TenantCreateForm = z.infer<typeof createTenantFormSchema>

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function TenantCreateDialog({ open, onOpenChange }: Props) {
    const [openPopover, setOpenPopover] = useState(false)
    const queryClient = useQueryClient()
    const form = useForm<TenantCreateForm>({
        resolver: zodResolver(createTenantFormSchema),
        defaultValues: { name: '', startDate: minDate, plan: '' }
    })

    const {
        data: allPlans,
        isLoading,
        error
    } = useGetPlansQuery()

    const features = [
        { value: 'prompt_bot', label: 'Prompt Bot' },
        { value: 'ama', label: 'AMA' },
        { value: 'reply_recommend', label: 'Reply Recommendation' },
    ]

    const { mutateAsync } = useCreateTenantMutation({
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: [GET_USER_TENANT_QUERY_KEY],
            })
        },
        onError: async () => {
            console.log('Failed to create tenant')
        }
    })

    const onSubmit = async (values: TenantCreateForm) => {
        console.log('submitting the form', values)
        await mutateAsync(values);
        form.reset()
        onOpenChange(false)
    }

    if (isLoading) return

    const planSelections = allPlans?.map(({name, id}) => {
        return {
            label: name,
            value: id
        }
    })

    return (
        <Dialog
            open={open}
            onOpenChange={(state) => {
                form.reset()
                onOpenChange(state)
            }}
        >
            <DialogContent className='sm:max-w-md'>
                <DialogHeader className='text-left'>
                    <DialogTitle className='flex items-center gap-2'>
                        <IconBuildingPlus /> Create Tenant
                    </DialogTitle>
                    <DialogDescription>
                        Tenant Creation.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form
                        id='tenant-create-form'
                        onSubmit={form.handleSubmit(onSubmit)}
                        className='space-y-4'
                    >
                        <FormField
                            control={form.control}
                            name='name'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Tenant Name</FormLabel>
                                    <FormControl>
                                        <Input
                                            type='name'
                                            placeholder='ACME & Co.'
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name='plan'
                            render={({ field }) => (
                                <FormItem className='flex flex-col'>
                                    <FormLabel>Plan</FormLabel>
                                    <Popover open={openPopover} onOpenChange={setOpenPopover}>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button
                                                    variant='outline'
                                                    role='combobox'
                                                    className={cn(
                                                        'w-full justify-between',
                                                        !field.value && 'text-muted-foreground'
                                                    )}
                                                >
                                                    {field.value
                                                        ? planSelections?.find(
                                                            (plan) => plan.value === field.value
                                                        )?.label
                                                        : 'Select plan'}
                                                    <CaretSortIcon className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className='w-full p-0'>
                                            <Command>
                                                <CommandInput placeholder='Search plan...' />
                                                <CommandEmpty>No plan found.</CommandEmpty>
                                                <CommandGroup>
                                                    <CommandList>
                                                        {planSelections?.map((plan) => (
                                                            <CommandItem
                                                                value={plan.label}
                                                                key={plan.value}
                                                                onSelect={() => {
                                                                    form.setValue('plan', plan.value)
                                                                    setOpenPopover(false)
                                                                }}
                                                            >
                                                                <CheckIcon
                                                                    className={cn(
                                                                        'mr-2 h-4 w-4',
                                                                        plan.value === field.value
                                                                            ? 'opacity-100'
                                                                            : 'opacity-0'
                                                                    )}
                                                                />
                                                                {plan.label}
                                                            </CommandItem>
                                                        ))}
                                                    </CommandList>
                                                </CommandGroup>
                                            </Command>
                                        </PopoverContent>
                                    </Popover>
                                    <FormDescription>
                                        This is the plan that will be used assign subscription.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name='startDate'
                            render={({ field }) => (
                                <FormItem className='flex flex-col'>
                                    <FormLabel>Subscription Start Date</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button
                                                    variant={'outline'}
                                                    className={cn(
                                                        'w-full pl-3 text-left font-normal',
                                                        !field.value && 'text-muted-foreground'
                                                    )}
                                                >
                                                    {field.value ? (
                                                        format(field.value, 'MMM d, yyyy')
                                                    ) : (
                                                        <span>Pick a date</span>
                                                    )}
                                                    <CalendarIcon className='ml-auto h-4 w-4 opacity-50' />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className='w-auto p-0' align='start'>
                                            <Calendar
                                                mode='single'
                                                selected={field.value}
                                                onSelect={field.onChange}
                                                disabled={(date: Date) =>
                                                    date < new Date() || date < new Date('1900-01-01')
                                                }
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </form>
                </Form>
                <DialogFooter className='gap-y-2'>
                    <DialogClose asChild>
                        <Button variant='outline'>Cancel</Button>
                    </DialogClose>
                    <Button type='submit' form='tenant-create-form'>
                        Create <IconPlus />
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
