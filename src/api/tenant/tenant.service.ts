import { ApiService, TApiServiceOptions } from '@/api/apiService.ts'
import { withAuthHooks } from '@/api/auth'
import { TGetAllTenantPayload } from '@/api/tenant/tenant.types.ts'

const apiService = new ApiService()

apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class TenantService {
  rootEndpoint = `tenants` as const

  getTenants(pagination: { page: number, pageSize: number },options?: TApiServiceOptions) {
    const { page, pageSize } = pagination;
    return apiService.get<TGetAllTenantPayload[]>(
      `${this.rootEndpoint}?page=${page}&pageSize=${pageSize}`,
      options
    )
  }

  createTenant(payload: {name: string}, options?: TApiServiceOptions) {
    return apiService.post<boolean>(
        `${this.rootEndpoint}/`,
        payload,
        options
    )
  }
}

export const tenantService = new TenantService()
