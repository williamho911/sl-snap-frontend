import React from 'react'
import { Header } from '@/components/layout/header.tsx'
import { Main } from '@/components/layout/main.tsx'
import { DocumentSetupTabs } from '@/features/app/settings/document/components/document-setup-tabs.tsx'
import DocumentMapProvider from '@/features/app/settings/document/context/document-map-context.tsx'

interface Props {
  documentId: string
}

export default function DocumentMapSettings({ documentId }: Props) {
  return (
    <DocumentMapProvider>
      {/*===== Top Heading =====*/}
      <Header></Header>

      {/* ===== Main ===== */}
      <Main>
        <DocumentSetupTabs documentId={documentId} />
      </Main>
    </DocumentMapProvider>
  )
}
