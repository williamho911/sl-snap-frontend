import { handleAsync } from '@/utils'
import {TAuthLoginResponsePayload, withAuthHooks} from '@/api/auth'
import { ApiService, TApiServiceError, TApiServiceOptions } from '../apiService'
import {
  TCurrentUserResponsePayload,
  TUpdateUserRequestPayload,
  TUpdateUserResponsePayload,
  TUserInviteRequestPayload,
} from './user.types'
import {TGetAllTenantPayload} from "@/api/tenant";

const apiService = new ApiService()

apiService.extend({
  hooks: {
    ...withAuthHooks,
  },
})

class UserService {
  rootEndpoint = `user` as const
  userInviteEndpoint = `${this.rootEndpoint}/invite` as const

  updateUser(payload: TUpdateUserRequestPayload, options?: TApiServiceOptions) {
    return apiService.patch<TUpdateUserResponsePayload>(
      this.rootEndpoint,
      payload,
      options
    )
  }

  userInvite(payload: TUserInviteRequestPayload, options?: TApiServiceOptions) {
    return handleAsync<TApiServiceError, boolean>(() =>
        apiService.post<boolean>(
            `${this.userInviteEndpoint}`,
            payload,
            options
        )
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
}

export const userService = new UserService()
