function readEnv(key: keyof ImportMetaEnv, fallback: string): string {
  const value = import.meta.env[key]
  return typeof value === 'string' && value.length > 0 ? value : fallback
}

export const env = {
  appName: readEnv('VITE_APP_NAME', 'IgnisSafe Pro'),
  apiBaseUrl: readEnv('VITE_API_BASE_URL', '/api'),
  isDev: import.meta.env.DEV,
} as const
