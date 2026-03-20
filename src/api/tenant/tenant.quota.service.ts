import { ApiService, TApiServiceOptions } from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'

export type TTenantQuota = {
  amaQuota: number
  amaQuotaLimit: number
}

export type TTenantCreditQuota = {
  creditQuota: number
}

const apiService = new ApiService()

apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

export type TDecrementCreditQuotaPayload = {
  inputTokens: number
  outputTokens: number
}

/**
 * Two separate quota systems:
 *
 * amaQuota  — counts questions (flat rate: 1 per question).
 *             Decremented from the frontend after each successful chat completion.
 *
 * creditQuota — counts token cost (variable: based on prompt/completion tokens).
 *               Decremented from the frontend after chat completion, using token
 *               usage reported by the classifier in the SSE "complete" event.
 */
class TenantQuotaService {
  rootEndpoint = `tenants` as const

  getTenantQuota(tenantId: string, options?: TApiServiceOptions) {
    return apiService.get<TTenantQuota>(
      `${this.rootEndpoint}/${tenantId}/quota`,
      options
    )
  }

  /** Decrement amaQuota by 1 (called from frontend after chat completion) */
  decrementQuota(tenantId: string, options?: TApiServiceOptions) {
    return apiService.patch<TTenantQuota>(
      `${this.rootEndpoint}/${tenantId}/quota`,
      undefined,
      options
    )
  }

  getCreditQuota(tenantId: string, options?: TApiServiceOptions) {
    return apiService.get<TTenantCreditQuota>(
      `${this.rootEndpoint}/${tenantId}/credit-quota`,
      options
    )
  }

  /** Decrement creditQuota based on token usage */
  decrementCreditQuota(tenantId: string, payload: TDecrementCreditQuotaPayload, options?: TApiServiceOptions) {
    return apiService.patch<TTenantCreditQuota>(
      `${this.rootEndpoint}/${tenantId}/credit-quota`,
      payload,
      options
    )
  }
}

export const tenantQuotaService = new TenantQuotaService()