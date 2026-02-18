import * as React from 'react'
import { format } from 'date-fns'
import { CalendarIcon } from '@radix-ui/react-icons'
import { XIcon } from 'lucide-react'
// Re-use the DateRange type from react-day-picker for compatibility
import type { DateRange as RDPDateRange } from 'react-day-picker'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Calendar } from './calendar'
import { Popover, PopoverTrigger, PopoverContent } from './popover'
import { Separator } from './separator'

export type DateRange = RDPDateRange

/**
 * Props for the DateRangePicker component
 */
type Props = {
  /** The currently selected date range */
  value?: DateRange
  /** Callback function triggered when the date range changes */
  onChange?: (value?: DateRange) => void
  /** Placeholder text displayed when no date range is selected */
  placeholder?: string
  /** Additional CSS classes to apply to the root element */
  className?: string
}

export function DateRangePicker({
  value,
  onChange,
  placeholder = 'Select date range',
  className,
}: Props) {
  const hasValue = value?.from || value?.to

  const label = React.useMemo(() => {
    if (!value || (!value.from && !value.to)) return null
    const from = value.from ? format(value.from, 'MMM d, yyyy') : undefined
    const to = value.to ? format(value.to, 'MMM d, yyyy') : undefined

    if (from && to) return `${from} — ${to}`
    if (from) return `From ${from}`
    if (to) return `Until ${to}`
    return null
  }, [value])

  return (
    <div className={cn('w-full', className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant='outline'
            className={cn(
              'w-full text-left pl-3 pr-1 font-normal [&_svg]:pointer-events-auto',
              !label && 'text-muted-foreground'
            )}
            aria-label='Select date range'
          >
            <span className='flex-1 truncate'>
              {label ?? placeholder}
            </span>
            <div className='ml-auto flex items-center'>
              {hasValue && (
                <>
                  <XIcon
                    className='h-4 w-4 mx-2 cursor-pointer text-muted-foreground'
                    onPointerDown={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                    }}
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      onChange?.(undefined)
                    }}
                  />
                  <Separator orientation='vertical' className='flex min-h-6 h-full' />
                </>
              )}
              <CalendarIcon className='h-4 w-4 mx-2 opacity-50' />
            </div>
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-auto p-0' align='start'>
          <Calendar
            mode='range'
            defaultMonth={value?.from}
            selected={value}
            onSelect={(v) => {
              // Validate that from is not after to
              if (v?.from && v?.to && v.from > v.to) {
                // Invalid range, do not call onChange
                return;
              }
              onChange?.(v);
            }}
            disabled={{ after: new Date() }}
            excludeDisabled
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

export default DateRangePicker
