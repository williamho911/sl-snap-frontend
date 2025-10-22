import { ApiService, TApiServiceOptions } from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'

export type TTenantQuota = {
  amaQuota: number
  amaQuotaLimit: number
}

const apiService = new ApiService()

apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class TenantQuotaService {
  rootEndpoint = `tenants` as const

  getTenantQuota(tenantId: string, options?: TApiServiceOptions) {
    return apiService.get<TTenantQuota>(
      `${this.rootEndpoint}/${tenantId}/quota`,
      options
    )
  }

  decrementQuota(tenantId: string, options?: TApiServiceOptions) {
    return apiService.patch<TTenantQuota>(
      `${this.rootEndpoint}/${tenantId}/quota`,
      options
    )
  }
}

export const tenantQuotaService = new TenantQuotaService()