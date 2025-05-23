import {useMutation, UseMutationOptions, useQuery, UseQueryOptions} from "@tanstack/react-query";
import {TApiServiceError} from "@/api/apiService.ts";
import {TCustomFieldListSchema} from "@/features/app/settings/custom-fields/schemas/custom-field-list.schema.ts";
import {customFieldService} from "@/api/custom-field/custom-field.service.ts";
import {TUpdateUserRequestPayload, userService} from "@/api/user";
import {TUserUpdateMutationOptions} from "@/api/user/user.hook.ts";
import {TCustomFieldEditRequestPayload} from "@/api/custom-field/custom-field.types.ts";

export const GET_PAGINATED_CUSTOM_FIELD_QUERY_KEY = 'paginated-custom-fields'

export type TCustomFieldEditMutationOptions = UseMutationOptions<
    void,
    TApiServiceError
>

export const useCustomFieldListQuery = (
    { pageIndex, pageSize },
    options?: Omit<
        UseQueryOptions<RecursivePartial<TCustomFieldListSchema[]>, TApiServiceError>,
        'queryKey' | 'queryFn'
    >
) => {
    return useQuery({
        queryKey: [GET_PAGINATED_CUSTOM_FIELD_QUERY_KEY, { pageIndex, pageSize }],
        queryFn: () =>
            customFieldService.getPaginatedCustomFields({
                pageIndex,
                pageSize,
            }),
        ...options,
    })
}

export const useCustomFieldEditMutation = (options?: TCustomFieldEditMutationOptions) => {
    return useMutation({
        mutationFn: async (payload: TCustomFieldEditRequestPayload) =>
            await customFieldService.customFieldEdit(payload),
        ...options,
    })
}
