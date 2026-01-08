import { ApiService, TApiServiceOptions } from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import { TGetAllTenantPayload, TTenant } from '@/api/tenant/tenant.types.ts'

const apiService = new ApiService()

// Separate service for public endpoints (no auth required)
const publicApiService = new ApiService()

apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class TenantService {
  rootEndpoint = `tenants` as const

  /**
   * Validate tenant by slug (public endpoint - no auth required)
   * Returns tenant info if valid, null if not found
   */
  async validateTenantBySlug(slug: string): Promise<TTenant | null> {
    try {
      const response = await publicApiService.get<TTenant>(
        `${this.rootEndpoint}/validate/${slug}`
      )
      return response
    } catch (error) {
      // Return null if tenant not found (404) or any other error
      return null
    }
  }

  getTenants(
    pagination: { pageIndex: number; pageSize: number },
    options?: TApiServiceOptions
  ) {
    const { pageIndex, pageSize } = pagination
    return apiService.get<TGetAllTenantPayload[]>(
      `${this.rootEndpoint}?page=${pageIndex + 1}&perPage=${pageSize}`,
      options
    )
  }

  createTenant(payload: { name: string }, options?: TApiServiceOptions) {
    return apiService.post<boolean>(`${this.rootEndpoint}/`, payload, options)
  }

  deleteTenant(tenantId: string, options?: TApiServiceOptions) {
    return apiService.delete<boolean>(
      `${this.rootEndpoint}/${tenantId}`,
      options
    )
  }

  startStopTenant(tenantId: string, options?: TApiServiceOptions) {
    return apiService.patch<void>(
      `${this.rootEndpoint}/start-stop/${tenantId}`,
      options
    )
  }

  getSubscriptionExpiry(options?: TApiServiceOptions) {
    return apiService.get<{ endDate: Date }>(
      `${this.rootEndpoint}/subscription-expiry`,
      options
    )
  }
}

export const tenantService = new TenantService()
