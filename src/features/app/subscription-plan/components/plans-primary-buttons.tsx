import { IconPlus } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import {useNavigate} from "@tanstack/react-router";

export function PlansPrimaryButtons() {
    const navigate = useNavigate();
    const handleClick = async () => {
        await navigate({ to: '/subscription-plans/subscription-plan/create' })
    }

    return (
        <div className='flex gap-2'>
            <Button
                variant='outline'
                className='space-x-1'
                onClick={handleClick}
            >
                <span>New Subscription Plan</span> <IconPlus size={18} />
            </Button>
        </div>
    )
}
