import { useStore } from '@/store'
import { apiURL } from '@/utils'
import ky, { HTTPError, Options } from 'ky'
import { THttpService } from '../types/httpService'

export type TApiServiceOptions = Options
export type TApiServiceError<
  T = {
    message?: string
  },
> = HTTPError<T>

export class ApiService implements THttpService<Options> {
  public options: Options
  private kyInstance: ReturnType<(typeof ky)['create']>

  constructor(options: Options = {}) {
    this.options = options
    this.kyInstance = ky.create({
      hooks: {
        beforeRequest: [
          (request) => {
            if (request.url.includes('sign-in')) {
              const subDomain =
                window.location.host.split('.').length > 1
                  ? window.location.host.split('.')[0]
                  : 'cmrs'
              request.headers.set('X-Tenant-Id', subDomain)
            } else {
              const { tenant } = useStore.getState()
              request.headers.set('X-Tenant-Id', tenant?.slug as string)
            }
          },
        ],
        beforeError: [
            (error) => {
            const { response } = error as TApiServiceError
            console.log('**Response**', response)
            if (response.status === 401) {
              const { resetAuthStore } = useStore.getState()
              resetAuthStore()
              location.replace('/sign-in')
            }

            // generic http error message based on status code
            // const httpErrorMessage = i18n.t(["errors:http.status", "errors:http.unknown"], {
            //     context: response.status,
            //     status: response.status,
            // });

            // ERR_NON_2XX_3XX_RESPONSE
            // if server responded back with a bad request having body
            if (error instanceof HTTPError && response && response.body) {
              // console.log(await response.json())
              // error.message = httpErrorMessage;
              error.response =  response
            }

            return error
          },
        ],
      },
      prefixUrl: apiURL().toString(),
      retry: {
        limit: 0,
      },
      // credentials: 'include',
      mode: 'cors',
      ...options,
    })
  }

  public extend(options: Options) {
    this.kyInstance = this.kyInstance.extend(options)
  }

  public async get<R = unknown>(url: string, options?: Options): Promise<R> {
    return this.kyInstance.get(url, options).json()
  }

  public async post<R = unknown, B = unknown>(
    url: string,
    body: B,
    options?: Options
  ): Promise<R> {
    return this.kyInstance.post(url, { json: body, ...options }).json()
  }

  public async put<R = unknown, B = unknown>(
    url: string,
    body?: B,
    options?: Options
  ): Promise<R> {
    return this.kyInstance.put(url, { json: body, ...options }).json()
  }

  public async patch<R = unknown, B = unknown>(
    url: string,
    body?: B,
    options?: Options
  ): Promise<R> {
    return this.kyInstance.patch(url, { json: body, ...options }).json()
  }

  public async delete<R = unknown, B = unknown>(
    url: string,
    body?: B,
    options?: Options
  ): Promise<R> {
    return this.kyInstance.delete(url, { json: body, ...options }).json()
  }
}
