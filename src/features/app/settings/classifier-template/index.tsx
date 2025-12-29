import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Plus, FileText } from 'lucide-react'
import { useClassifierTemplatesQuery } from '@/api/classifier-template'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { Button } from '@/components/ui/button.tsx'
import { columns } from '@/features/app/settings/classifier-template/components/template-columns.tsx'
import { TemplateTable } from '@/features/app/settings/classifier-template/components/template-table.tsx'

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
        <div className='mb-6 flex items-center justify-between'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight text-primary-800'>
              Classifier Templates
            </h1>
            <p className='text-sm text-muted-foreground mt-1'>
              Manage your classifier templates for sentiment, category, and product classifications.
            </p>
          </div>
          <Button
            onClick={() => navigate({ to: '/settings/classifier-templates/new' })}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create New Template
          </Button>
        </div>
        <div className='min-h-screen text-foreground'>
          <div className='container space-y-6 px-0'>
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
                  onClick={() => navigate({ to: '/settings/classifier-templates/new' })}
                  className="flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Create Your First Template
                </Button>
              </div>
            ) : (
              <div className='pb-8'>
                <TemplateTable
                  data={templates}
                  columns={columns}
                />
              </div>
            )}
          </div>
        </div>
      </Main>
    </>
  )
}
