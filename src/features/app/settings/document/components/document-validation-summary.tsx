import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

interface ValidationIssue {
  type: string
  rows: number[]
  severity: 'error' | 'warning'
}

interface ValidationSummaryProps {
  totalRecords: number
  validRecords: number
  invalidRecords: number
  skippedRecords: number
  issues: ValidationIssue[]
  className?: string
}

export default function ValidationSummary({
  totalRecords,
  validRecords,
  invalidRecords,
  skippedRecords,
  issues,
  className,
}: ValidationSummaryProps) {
  const formatRowNumbers = (rows: number[]): string => {
    if (rows.length <= 3) {
      return rows.join(', ')
    }
    return `${rows.slice(0, 3).join(', ')} +${rows.length - 3} more`
  }

  return (
    <div className={className}>
      {/* Statistics Cards */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-8'>
        <Card>
          <CardContent className='p-6'>
            <div className='text-2xl font-bold text-gray-900'>
              {totalRecords}
            </div>
            <div className='text-sm text-gray-500'>Total Records</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className='p-6'>
            <div className='text-2xl font-bold text-green-600'>
              {validRecords}
            </div>
            <div className='text-sm text-gray-500'>Valid Records</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className='p-6'>
            <div className='text-2xl font-bold text-red-600'>
              {invalidRecords}
            </div>
            <div className='text-sm text-gray-500'>Invalid Records</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className='p-6'>
            <div className='text-2xl font-bold text-orange-600'>
              {skippedRecords}
            </div>
            <div className='text-sm text-gray-500'>Skipped Records</div>
          </CardContent>
        </Card>
      </div>

      {/* Validation Issues */}
      {/*{issues.length > 0 && (*/}
      {/*  <div>*/}
      {/*    <h3 className='text-lg font-semibold text-gray-900 mb-2'>*/}
      {/*      Validation Issues*/}
      {/*    </h3>*/}
      {/*    <p className='text-sm text-gray-500 mb-4'>*/}
      {/*      The following issues were found in your data*/}
      {/*    </p>*/}

      {/*    <div className='space-y-3'>*/}
      {/*      {issues.map((issue, index) => (*/}
      {/*        <div key={index} className='flex items-start gap-3'>*/}
      {/*          <div className='flex-shrink-0 mt-0.5'>*/}
      {/*            <div className='w-2 h-2 bg-red-500 rounded-full'></div>*/}
      {/*          </div>*/}
      {/*          <div className='flex-1'>*/}
      {/*            <div className='flex items-center gap-2'>*/}
      {/*              <span className='text-sm font-medium text-gray-900'>*/}
      {/*                {issue.type}*/}
      {/*              </span>*/}
      {/*              <Badge variant='secondary' className='text-xs'>*/}
      {/*                Row {formatRowNumbers(issue.rows)}*/}
      {/*              </Badge>*/}
      {/*            </div>*/}
      {/*          </div>*/}
      {/*        </div>*/}
      {/*      ))}*/}
      {/*    </div>*/}
      {/*  </div>*/}
      {/*)}*/}
    </div>
  )
}
