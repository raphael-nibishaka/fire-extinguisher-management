import { apiClient } from '@/api/client'
import type { HealthResponse } from '@/api/types'

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>('/health')
  return data
}
