import { handleAsync } from '@/utils'
import { ApiService, TApiServiceError, TApiServiceOptions } from '../apiService'
import {
  TAuthLoginRequestPayload,
  TAuthLoginResponsePayload,
  TAuthRefreshAccessTokenRequestPayload,
  TAuthRefreshAccessTokenResponsePayload,
} from './auth.types'

const apiService = new ApiService()

interface TVerifyOTPRequestPayload {
  ref: string
  code: string
}

class AuthService {
  rootEndpoint = `auth` as const
  loginEndpoint = `${this.rootEndpoint}/sign-in` as const
  verifyOTPEndpoint = `${this.rootEndpoint}/verify-otp` as const
  logoutEndpoint = `${this.rootEndpoint}/sign-out` as const
  refreshAccessTokenEndpoint =
    `${this.rootEndpoint}/refreshAccessToken` as const

  login(payload: TAuthLoginRequestPayload, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, TAuthLoginResponsePayload>(() =>
          apiService.post(this.loginEndpoint, payload, options)
    )
  }

  verifyOTP(payload: TVerifyOTPRequestPayload, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, TAuthLoginResponsePayload>(() =>
      apiService.post(this.verifyOTPEndpoint, payload, options)
    )
  }

  logout(userId: string, options?: TApiServiceOptions) {
    return apiService.post<void>(this.logoutEndpoint, { userId }, options)
  }

  refreshAccessToken(
    payload: TAuthRefreshAccessTokenRequestPayload,
    options?: TApiServiceOptions
  ) {
    return handleAsync<
      TApiServiceError,
      TAuthRefreshAccessTokenResponsePayload
    >(() => apiService.post(this.refreshAccessTokenEndpoint, payload, options))
  }
}

export const authService = new AuthService()
