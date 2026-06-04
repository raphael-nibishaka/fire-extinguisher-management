import type { AxiosError } from 'axios'
import type { ApiErrorBody } from '@/api/types'

export class ApiError extends Error {
  readonly status: number
  readonly body: ApiErrorBody | undefined

  constructor(message: string, status: number, body?: ApiErrorBody) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  const axiosError = error as AxiosError<ApiErrorBody>
  if (axiosError?.isAxiosError) {
    const status = axiosError.response?.status ?? 0
    const body = axiosError.response?.data
    const errorField = body?.error
    const nestedMessage = typeof errorField === 'string' ? errorField : errorField?.message
    const message =
      body?.message ??
      nestedMessage ??
      (axiosError.code === 'ECONNABORTED' ? 'Request timed out. Please try again.' : undefined) ??
      (status === 0 ? 'Cannot reach the server. Please check your connection.' : undefined) ??
      axiosError.message ??
      'Request failed'

    return new ApiError(message, status, body)
  }

  if (error instanceof Error) {
    return new ApiError(error.message, 0)
  }

  return new ApiError('Unknown error', 0)
}
