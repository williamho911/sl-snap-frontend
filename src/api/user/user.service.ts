import { handleAsync } from '@/utils'
import { withAuthHooks } from '@/api/auth'
import { TGetAllTenantPayload } from '@/api/tenant'
import { ApiService, TApiServiceError, TApiServiceOptions } from '../apiService'
import {
  TCurrentUserResponsePayload,
  TDeleteUserRequestPayload,
  TUpdateUserRequestPayload,
  TUpdateUserResponsePayload,
  TUserInviteRequestPayload,
} from './user.types'

const apiService = new ApiService()

apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class UserService {
  rootEndpoint = `user` as const
  userInviteEndpoint = `${this.rootEndpoint}/invite` as const
  userDeleteEndpoint = `${this.rootEndpoint}/delete` as const

  updateUser(payload: TUpdateUserRequestPayload, options?: TApiServiceOptions) {
    return apiService.patch<TUpdateUserResponsePayload>(
      this.rootEndpoint,
      payload,
      options
    )
  }

  userInvite(payload: TUserInviteRequestPayload, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, boolean>(() =>
      apiService.post<boolean>(`${this.userInviteEndpoint}`, payload, options)
    )
  }

  deleteUser(payload: TDeleteUserRequestPayload, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, boolean>(() =>
      apiService.delete<boolean>(`${this.userDeleteEndpoint}`, payload, options)
    )
  }

  getCurrentUserDetail(options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, TCurrentUserResponsePayload>(() =>
      apiService.get<TCurrentUserResponsePayload>(
        `${this.rootEndpoint}/me`,
        options
      )
    )
  }

  getUsers(options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, TCurrentUserResponsePayload[]>(() =>
      apiService.get<TCurrentUserResponsePayload[]>(
        `${this.rootEndpoint}`,
        options
      )
    )
  }

  getUserTenants(options?: TApiServiceOptions) {
    return apiService.get<TGetAllTenantPayload[]>(
      `${this.rootEndpoint}/user-tenants`,
      options
    )
  }

  getTenantInfo(options?: TApiServiceOptions) {
    return apiService.get<{ slug: string; isPrimaryTenant: boolean }>(
      `${this.rootEndpoint}/tenant-info`,
      options
    )
  }
}

export const userService = new UserService()
