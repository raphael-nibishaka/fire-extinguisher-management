import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'

export type ExtinguisherOption = {
  id: string
  serialNumber: string
  location: string
}

export type InspectorOption = {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
}

export function useExtinguisherOptions() {
  return useQuery({
    queryKey: ['extinguisher-options'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: ExtinguisherOption[] }>(
        '/extinguishers?limit=100',
      )
      return data.data
    },
  })
}

export function useInspectorOptions(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['inspector-options'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: InspectorOption[] }>('/users?limit=100')
      return data.data.filter((u) => u.role === 'inspector')
    },
  })
}

export function useStandardUserOptions(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['standard-user-options'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: InspectorOption[] }>('/users?limit=100')
      return data.data.filter((u) => u.role === 'user')
    },
  })
}
