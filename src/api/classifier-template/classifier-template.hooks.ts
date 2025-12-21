import {
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
} from '@tanstack/react-query'
import { TApiServiceError } from '@/api/apiService.ts'
import { classifierTemplateService } from './classifier-template.service'
import { 
  ClassifierTemplate,
  CreateClassifierTemplatePayload,
  UpdateClassifierTemplatePayload,
  GetClassifierTemplateListParams
} from './classifier-template.types'

export const GET_CLASSIFIER_TEMPLATES_QUERY_KEY = 'classifier-templates'
export const GET_CLASSIFIER_TEMPLATE_QUERY_KEY = 'classifier-template'

export type TCreateClassifierTemplateMutationOptions = UseMutationOptions<
  ClassifierTemplate,
  TApiServiceError,
  CreateClassifierTemplatePayload
>

export type TUpdateClassifierTemplateMutationOptions = UseMutationOptions<
  ClassifierTemplate,
  TApiServiceError,
  { templateId: string; payload: UpdateClassifierTemplatePayload }
>

export type TDeleteClassifierTemplateMutationOptions = UseMutationOptions<
  { message: string },
  TApiServiceError,
  string
>

export const useCreateClassifierTemplateMutation = (
  options?: TCreateClassifierTemplateMutationOptions
) => {
  return useMutation({
    mutationFn: async (payload: CreateClassifierTemplatePayload) =>
      classifierTemplateService.createTemplate(payload),
    ...options,
  })
}

export const useUpdateClassifierTemplateMutation = (
  options?: TUpdateClassifierTemplateMutationOptions
) => {
  return useMutation({
    mutationFn: async ({ templateId, payload }: { templateId: string; payload: UpdateClassifierTemplatePayload }) =>
      classifierTemplateService.updateTemplate(templateId, payload),
    ...options,
  })
}

export const useDeleteClassifierTemplateMutation = (
  options?: TDeleteClassifierTemplateMutationOptions
) => {
  return useMutation({
    mutationFn: async (templateId: string) =>
      classifierTemplateService.deleteTemplate(templateId),
    ...options,
  })
}

export const useClassifierTemplatesQuery = (
  params?: GetClassifierTemplateListParams,
  options?: Omit<
    UseQueryOptions<ClassifierTemplate[], TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CLASSIFIER_TEMPLATES_QUERY_KEY, params],
    queryFn: () => classifierTemplateService.getTemplates(params),
    ...options,
  })
}

export const useClassifierTemplateQuery = (
  templateId: string,
  options?: Omit<
    UseQueryOptions<ClassifierTemplate, TApiServiceError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: [GET_CLASSIFIER_TEMPLATE_QUERY_KEY, templateId],
    queryFn: () => classifierTemplateService.getTemplate(templateId),
    enabled: !!templateId,
    ...options,
  })
}