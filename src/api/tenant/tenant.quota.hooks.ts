import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tenantQuotaService, TTenantQuota, TTenantCreditQuota, TDecrementCreditQuotaPayload } from './tenant.quota.service'

export const useTenantQuota = (tenantId: string | undefined) => {
  return useQuery<TTenantQuota>({
    queryKey: ['tenant-quota', tenantId],
    queryFn: () => tenantQuotaService.getTenantQuota(tenantId!),
    enabled: !!tenantId,
    staleTime: 1000 * 60 * 10, // 10 minutes - longer cache
    refetchInterval: false, // Disable automatic refetching to prevent performance issues
    refetchOnWindowFocus: true, // Refetch when user returns to tab
    refetchOnMount: true, // Refetch when component mounts
  })
}

export const useTenantCreditQuota = (tenantId: string | undefined) => {
  return useQuery<TTenantCreditQuota>({
    queryKey: ['tenant-credit-quota', tenantId],
    queryFn: () => tenantQuotaService.getCreditQuota(tenantId!),
    enabled: !!tenantId,
    staleTime: 1000 * 60 * 10,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  })
}

export const useDecrementQuota = (tenantId: string | undefined) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => tenantQuotaService.decrementQuota(tenantId!),
    onSuccess: (data) => {
      // Update the quota cache with the new value
      queryClient.setQueryData(['tenant-quota', tenantId], data)
    },
  })
}

export const useDecrementCreditQuota = (tenantId: string | undefined) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: TDecrementCreditQuotaPayload) =>
      tenantQuotaService.decrementCreditQuota(tenantId!, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(['tenant-credit-quota', tenantId], data)
    },
  })
}