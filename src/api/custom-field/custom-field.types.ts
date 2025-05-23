import {z} from "zod";

export const customFieldEditSchema = z.object({
    name: z.string(),
});

export type TCustomFieldEdit = z.infer<typeof customFieldEditSchema>
export type TCustomFieldEditRequestPayload = RecursivePartial<TCustomFieldEdit>
