import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { CheckIcon, XCircle, ChevronDown, XIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'

/**
 * Variants for the multi-select component to handle different styles.
 * Uses class-variance-authority (cva) to define different styles based on "variant" prop.
 */
const multiSelectVariants = cva(
  process.env.NODE_ENV === 'development'
    ? 'mx-1 my-0.5' // Reduced margins for better space utilization
    : 'mx-1 my-0.5 transition ease-in-out delay-150 hover:-translate-y-1 hover:scale-110 duration-300',
  {
    variants: {
      variant: {
        default:
          'border-foreground/10 text-foreground bg-card hover:bg-card/80',
        secondary:
          'border-foreground/10 bg-secondary text-secondary-foreground hover:bg-secondary/80',
        destructive:
          'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
        inverted: 'inverted',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

/**
 * Props for MultiSelect component
 */
interface MultiSelectProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof multiSelectVariants> {
  /**
   * An array of option objects to be displayed in the multi-select component.
   * Each option object has a label, value, and an optional icon.
   */
  options: {
    /** The text to display for the option. */
    label: string
    /** The unique value associated with the option. */
    value: string
    /** Optional icon component to display alongside the option. */
    icon?: React.ComponentType<{ className?: string }>
  }[]

  /**
   * Callback function triggered when the selected values change.
   * Receives an array of the new selected values.
   */
  onValueChange: (value: string[]) => void

  /** The default selected values when the component mounts. */
  defaultValue?: string[]

  /**
   * Controlled value - when provided, the component becomes controlled.
   * The selectedValues will sync with this prop.
   */
  value?: string[]

  /**
   * Placeholder text to be displayed when no values are selected.
   * Optional, defaults to "Select options".
   */
  placeholder?: string

  /**
   * Animation duration in seconds for the visual effects (e.g., bouncing badges).
   * Optional, defaults to 0 (no animation).
   */
  animation?: number

  /**
   * Maximum number of items to display. Extra selected items will be summarized.
   * Optional, defaults to 3.
   */
  maxCount?: number

  /**
   * The modality of the popover. When set to true, interaction with outside elements
   * will be disabled and only popover content will be visible to screen readers.
   * Optional, defaults to false.
   */
  modalPopover?: boolean


  /**
   * Additional class names to apply custom styles to the multi-select component.
   * Optional, can be used to add custom styles.
   */
  className?: string
}

export const MultiSelect = React.memo(React.forwardRef<
  HTMLButtonElement,
  MultiSelectProps
>(
  (
    {
      options: initialOptions,
      onValueChange,
      variant,
      defaultValue = [],
      value,
      placeholder = 'Select options',
      maxCount = 6,
      modalPopover = false,
      className,
      ...props
    },
    ref
  ) => {
    const [options, setOptions] = React.useState(initialOptions)
    const [selectedValues, setSelectedValues] =
      React.useState<string[]>(value ?? defaultValue)

    // Sync options when initialOptions change (e.g. async data loading)
    React.useEffect(() => {
      setOptions(initialOptions)
    }, [initialOptions])

    // Sync internal state with controlled value prop
    React.useEffect(() => {
      if (value !== undefined) {
        setSelectedValues(value)
      }
    }, [value])
    const [isPopoverOpen, setIsPopoverOpen] = React.useState(false)
    const [searchValue, setSearchValue] = React.useState('')

    // 🚀 Performance: Memoize options lookup map for O(1) access
    const optionsMap = React.useMemo(() =>
      new Map(options.map(opt => [opt.value, opt])),
      [options]
    )

    // 🚀 Performance: Memoize selected options for rendering
    const selectedOptionsForDisplay = React.useMemo(() =>
      selectedValues.slice(0, maxCount).map(value => optionsMap.get(value)).filter((option): option is NonNullable<typeof option> => Boolean(option)),
      [selectedValues, maxCount, optionsMap]
    )

    const handleInputKeyDown = (
      event: React.KeyboardEvent<HTMLInputElement>
    ) => {
      if (event.key === 'Enter') {
        setIsPopoverOpen(true)
      } else if (event.key === 'Backspace' && !event.currentTarget.value) {
        const newSelectedValues = [...selectedValues]
        newSelectedValues.pop()
        setSelectedValues(newSelectedValues)
        onValueChange(newSelectedValues)
      }
    }

    // 🚀 Performance: Memoize event handlers to prevent unnecessary re-renders
    const toggleOption = React.useCallback((option: string) => {
      const newSelectedValues = selectedValues.includes(option)
        ? selectedValues.filter((value) => value !== option)
        : [...selectedValues, option]
      setSelectedValues(newSelectedValues)
      onValueChange(newSelectedValues)
    }, [selectedValues, onValueChange])

    const handleClear = React.useCallback(() => {
      setSelectedValues([])
      onValueChange([])
    }, [onValueChange])

    const handleTogglePopover = React.useCallback(() => {
      if (!props.disabled) {
        setIsPopoverOpen((prev) => !prev)
      }
    }, [props.disabled])

    const clearExtraOptions = React.useCallback(() => {
      const newSelectedValues = selectedValues.slice(0, maxCount)
      setSelectedValues(newSelectedValues)
      onValueChange(newSelectedValues)
    }, [selectedValues, maxCount, onValueChange])

    const toggleAll = React.useCallback(() => {
      if (selectedValues.length === options.length) {
        handleClear()
      } else {
        const allValues = options.map((option) => option.value)
        setSelectedValues(allValues)
        onValueChange(allValues)
      }
    }, [selectedValues.length, options.length, options, handleClear, onValueChange])

    const handleSearchChange = (value: string) => {
      setSearchValue(value)
      const filtered = initialOptions.filter(opt => opt.label.toLowerCase().includes(value.toLowerCase()))
      setOptions(filtered)
    }

    const clearSearch = () => {
      setSearchValue('')
      setOptions(initialOptions)
    }


    return (
      <Popover
        open={isPopoverOpen && !props.disabled}
        onOpenChange={(open) => {
          if (!props.disabled) {
            setIsPopoverOpen(open)
            if (!open) {
              clearSearch() // Clear search when popup closes
            }
          }
        }}
        modal={modalPopover}
      >
        <PopoverTrigger asChild>
          <Button
            ref={ref}
            {...props}
            onClick={handleTogglePopover}
            className={cn(
              'flex w-full p-1 rounded-md border min-h-10 h-auto items-center justify-between bg-inherit hover:bg-inherit [&_svg]:pointer-events-auto',
              className
            )}
          >
            {selectedValues.length > 0 ? (
              <div className='flex justify-between items-center w-full'>
                <div className='flex flex-wrap items-center'>
                  {selectedOptionsForDisplay.map((option) => {
                    const IconComponent = option?.icon
                    return (
                      <Badge
                        key={option.value}
                        className={cn(multiSelectVariants({ variant }), 'font-normal max-w-[172px]')}
                        title={option.label} // Show full label on hover
                      >
                        {IconComponent && (
                          <IconComponent className='h-4 w-4 mr-2 flex-shrink-0' />
                        )}
                        <span className="truncate">{option?.label}</span>
                        <XCircle
                          className={cn('ml-2 h-4 w-4', props.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}
                          onClick={(event) => {
                            if (!props.disabled) {
                              event.stopPropagation()
                              toggleOption(option.value)
                            }
                          }}
                        />
                      </Badge>
                    )
                  })}
                  {selectedValues.length > maxCount && (
                    <Badge
                      className={cn(
                        'bg-transparent text-foreground border-foreground/1 hover:bg-transparent font-normal',
                        multiSelectVariants({ variant })
                      )}
                    >
                      {`+ ${selectedValues.length - maxCount} more`}
                      <XCircle
                        className={cn('ml-2 h-4 w-4', props.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}
                        onClick={(event) => {
                          if (!props.disabled) {
                            event.stopPropagation()
                            clearExtraOptions()
                          }
                        }}
                      />
                    </Badge>
                  )}
                </div>
                <div className='flex items-center justify-between'>
                  <XIcon
                    className={cn('h-4 mx-2 text-muted-foreground', props.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}
                    onClick={(event) => {
                      if (!props.disabled) {
                        event.stopPropagation()
                        handleClear()
                      }
                    }}
                  />
                  <Separator
                    orientation='vertical'
                    className='flex min-h-6 h-full'
                  />
                  <ChevronDown className='h-4 mx-2 cursor-pointer text-muted-foreground' />
                </div>
              </div>
            ) : (
              <div className='flex items-center justify-between w-full mx-auto'>
                <span className='text-sm text-muted-foreground mx-3'>
                  {placeholder}
                </span>
                <ChevronDown className='h-4 cursor-pointer text-muted-foreground mx-2' />
              </div>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className='w-[var(--radix-popover-trigger-width)] min-w-[200px] max-w-[400px] p-0'
          align='start'
          onEscapeKeyDown={() => setIsPopoverOpen(false)}
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder='Search...'
              value={searchValue}
              onValueChange={handleSearchChange}
            />
            <div className="max-h-80 overflow-hidden flex flex-col">
              <CommandEmpty>No results found.</CommandEmpty>
              <div
                role="option"
                aria-selected={selectedValues.length === options.length}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  toggleAll()
                }}
                className='cursor-pointer flex-shrink-0 px-2 py-2 text-sm flex items-center hover:bg-accent hover:text-accent-foreground rounded-sm'
              >
                <div
                  className={cn(
                    'mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary',
                    selectedValues.length === options.length
                      ? 'bg-primary text-primary-foreground'
                      : 'opacity-50 [&_svg]:invisible'
                  )}
                >
                  <CheckIcon className='h-4 w-4' />
                </div>
                <span>(Select All)</span>
              </div>
              <div className="flex-1 overflow-y-auto">
                {options.map((option, index) => {
                  const isSelected = selectedValues.includes(option.value)
                  return (
                    <div
                      key={option.value}
                      role="option"
                      aria-selected={isSelected}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleOption(option.value)
                      }}
                      className='cursor-pointer px-2 py-2 text-sm flex items-center hover:bg-accent hover:text-accent-foreground rounded-sm'
                      title={option.label} // Show full label on hover
                    >
                      <div
                        className={cn(
                          'mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary flex-shrink-0',
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'opacity-50 [&_svg]:invisible'
                        )}
                      >
                        <CheckIcon className='h-4 w-4' />
                      </div>
                      {option.icon && (
                        <option.icon className='mr-2 h-4 w-4 text-muted-foreground flex-shrink-0' />
                      )}
                      <span className="truncate flex-1">{option.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
              <CommandSeparator />
              <CommandGroup>
                <div className='flex items-center justify-between'>
                  {selectedValues.length > 0 && (
                    <>
                      <CommandItem
                        onSelect={handleClear}
                        className='flex-1 justify-center cursor-pointer'
                      >
                        Clear
                      </CommandItem>
                      <Separator
                        orientation='vertical'
                        className='flex min-h-6 h-full'
                      />
                    </>
                  )}
                  <CommandItem
                    onSelect={() => {
                      clearSearch() // Clear search when closing
                      setIsPopoverOpen(false)
                    }}
                    className='flex-1 justify-center cursor-pointer max-w-full'
                  >
                    Close
                  </CommandItem>
                </div>
              </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
    )
  }
))

MultiSelect.displayName = 'MultiSelect'
