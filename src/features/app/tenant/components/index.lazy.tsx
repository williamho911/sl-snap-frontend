import {createLazyFileRoute} from "@tanstack/react-router";
import Tenant from "@/features/app/tenant";

export const Route = createLazyFileRoute('/_authenticated/tenants/')({
    component: Tenant,
})
