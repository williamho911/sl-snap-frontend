import { handleAsync } from '@/utils'
import {
  ApiService,
  TApiServiceError,
  TApiServiceOptions,
} from '@/api/apiService.ts'

const apiService = new ApiService()

class ExternalService {
  rootEndpoint = `external` as const
  verifyEmailEndpoint = `${this.rootEndpoint}/verify-email`

  verifyEmail(payload: { token: string }, options?: TApiServiceOptions) {
    const { token } = payload
    const encodedToken = encodeURIComponent(token)
    return handleAsync<TApiServiceError, { email: string; tenant: string }>(
      () =>
        apiService.get(
          `${this.verifyEmailEndpoint}?token=${encodedToken}`,
          options
        )
    )
  }
}

export const externalService = new ExternalService()
