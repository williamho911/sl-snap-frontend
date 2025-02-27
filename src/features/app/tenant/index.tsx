import TenantsProvider from "@/features/app/tenant/context/tenants-context.tsx";
import {Header} from "@/components/layout/header.tsx";
import {Main} from "@/components/layout/main.tsx";
import {useGetTenantsQuery} from "@/api/tenant";
import {TenantsTable} from "@/features/app/tenant/components/tenants-table.tsx";
import {columns} from "@/features/app/tenant/components/tenants-columns.tsx";
import React, {useState} from "react";

export default function Tenant() {
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const { data, isPending, refetch } = useGetTenantsQuery({ page, pageSize });
    if (isPending) return <>loading...</>

    const getPageData = async (p: number, s: number) => {
        console.log('Get page data', p, s)
        setPage(p)
        setPageSize(s)
        console.log(page, pageSize)
        await refetch()
        // setTimeout(async () => {
        //     await refetch()
        // }, 100)
    }

    return (
        <TenantsProvider>
            <Header></Header>

            <Main>
                <div className='mb-2 flex items-center justify-between space-y-2 flex-wrap'>
                    <div>
                        <h2 className='text-2xl font-bold tracking-tight'>Tenant List</h2>
                        <p className='text-muted-foreground'>
                            Manage your tenants.
                        </p>
                    </div>
                </div>
                <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-x-12 lg:space-y-0'>
                    <TenantsTable data={data} columns={columns} getPageData={getPageData} />
                </div>
            </Main>
        </TenantsProvider>
    )
}
