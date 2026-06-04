export type ApiErrorBody = {
  message?: string
  error?: string | { message?: string; code?: string }
  status?: number
}

export type HealthResponse = {
  status: string
  timestamp?: string
}
