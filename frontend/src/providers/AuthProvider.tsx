import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import * as authApi from '@/api/auth'
import type { AuthUser } from '@/api/auth'

type AuthContextValue = {
  user: AuthUser | null
  accessToken: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setSession: (accessToken: string, refreshToken: string, user: AuthUser) => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const ACCESS_KEY = 'fems_access_token'
const REFRESH_KEY = 'fems_refresh_token'
const USER_KEY = 'fems_user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  })
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem(ACCESS_KEY),
  )
  const [isLoading, setIsLoading] = useState(true)

  const setSession = useCallback((token: string, refresh: string, u: AuthUser) => {
    localStorage.setItem(ACCESS_KEY, token)
    localStorage.setItem(REFRESH_KEY, refresh)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setAccessToken(token)
    setUser(u)
  }, [])

  const clearSession = useCallback(() => {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
    localStorage.removeItem(USER_KEY)
    setAccessToken(null)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    if (!accessToken) return
    try {
      const { user: u } = await authApi.getMe(accessToken)
      localStorage.setItem(USER_KEY, JSON.stringify(u))
      setUser(u)
    } catch {
      clearSession()
    }
  }, [accessToken, clearSession])

  useEffect(() => {
    if (accessToken) {
      refreshUser().finally(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authApi.login(email, password)
      setSession(result.accessToken, result.refreshToken, result.user)
    },
    [setSession],
  )

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem(REFRESH_KEY)
    if (refresh) {
      try {
        await authApi.logout(refresh, accessToken ?? undefined)
      } catch {
        /* ignore */
      }
    }
    clearSession()
  }, [accessToken, clearSession])

  const value = useMemo(
    () => ({ user, accessToken, isLoading, login, logout, setSession, refreshUser }),
    [user, accessToken, isLoading, login, logout, setSession, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
