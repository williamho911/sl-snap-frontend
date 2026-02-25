import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Plus, FileText } from 'lucide-react'
import { useClassifierTemplatesQuery } from '@/api/classifier-template'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { Button } from '@/components/ui/button.tsx'
import { columns } from '@/features/app/settings/classifier/components/template-columns.tsx'
import { TemplateTable } from '@/features/app/settings/classifier/components/template-table.tsx'

export default function ClassifierTemplateSettings() {
  const navigate = useNavigate()
  const { data: templates = [], isPending } = useClassifierTemplatesQuery({ includePublic: true })

  if (isPending) return <>Loading...</>

  return (
    <>
      {/*===== Top Heading =====*/}
      <Header></Header>

      {/* ===== Main ===== */}
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Classifiers</h2>
            <p className='text-muted-foreground'>
              Manage your classifier templates for sentiment, category, and product classifications.
            </p>
          </div>
          <Button
            onClick={() => navigate({ to: '/settings/classifiers/new' })}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create New Template
          </Button>
        </div>
        <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
          {templates.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-16 px-6 text-center border border-dashed rounded-lg'>
              <div className='w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4'>
                <FileText className='w-8 h-8 text-gray-400' />
              </div>
              <h3 className='text-lg font-semibold text-gray-900 mb-2'>
                No templates found
              </h3>
              <p className='text-sm text-gray-600 max-w-md mb-6'>
                Create your first classifier template by defining sentiments, categories, and products for classification tasks.
              </p>
              <Button
                onClick={() => navigate({ to: '/settings/classifiers/new' })}
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create Your First Template
              </Button>
            </div>
          ) : (
            <TemplateTable
              data={templates}
              columns={columns}
            />
          )}
        </div>
      </Main>
    </>
  )
}
