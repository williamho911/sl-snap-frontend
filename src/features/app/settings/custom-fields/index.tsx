import React, {useState} from "react";
import {PaginationState} from "@tanstack/react-table";
import {Header} from "@/components/layout/header.tsx";
import CustomFieldProvider from "@/features/app/settings/custom-fields/context/custom-field-context.tsx";
import {Main} from "@/components/layout/main.tsx";
import {useCustomFieldListQuery} from "@/api/custom-field";
import {CustomFieldsTable} from "@/features/app/settings/custom-fields/components/custon-fields-table.tsx";
import {columns} from "@/features/app/settings/custom-fields/components/custom-field-columns.tsx";
import {UsersPrimaryButtons} from "@/features/app/user/components/users-primary-buttons.tsx";
import {
    CustomFieldsPrimaryButtons
} from "@/features/app/settings/custom-fields/components/custom-fields-primary-buttons.tsx";
import {CustomFieldsDialogs} from "@/features/app/settings/custom-fields/components/custom-fields-dialogs.tsx";

export default function CustomFieldSettings() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    })

    const { data, isPending } = useCustomFieldListQuery(pagination, {
        staleTime: 0,
    })
    if (isPending) return <>loading...</>

    return (
        <CustomFieldProvider>
            {/*===== Top Heading =====*/}
            <Header></Header>

            {/* ===== Main ===== */}
            <Main>
                <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
                    <div>
                        <h2 className='text-2xl font-bold tracking-tight'>Custom Fields</h2>
                        <p className='text-muted-foreground'>
                            Manage your custom fields here.
                        </p>
                    </div>
                    <CustomFieldsPrimaryButtons/>
                </div>
                <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
                    <CustomFieldsTable
                        data={data?.items}
                        totalItems={data?.count || 0}
                        columns={columns}
                        pagination={pagination}
                        setPagination={setPagination}
                    />
                </div>
            </Main>
            <CustomFieldsDialogs/>
        </CustomFieldProvider>
    )
}
