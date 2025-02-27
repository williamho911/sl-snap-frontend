import {z} from "zod";

const tenantSchema = z.object({
    id: z.string(),
    name: z.string()
});

export type Tenant = z.infer<typeof tenantSchema>
