import { RefreshCw, Server } from 'lucide-react'
import { ApiError } from '@/api/errors'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Spinner'
import { env } from '@/config/env'
import { useHealth } from '@/hooks/useHealth'

export function ApiStatusPage() {
  const { data, error, isLoading, isFetching, refetch } = useHealth()
  const apiError = error instanceof ApiError ? error : undefined

  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">API Status</h1>
        <p className="page__description">
          Requests <code>{env.apiBaseUrl}/health</code> via the shared API client.
        </p>
      </header>

      <Card title="Backend" description="Verify your API is reachable.">
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
          <Server className="icon icon--lg" aria-hidden />

          <div style={{ flex: 1 }}>
            {isLoading && <Spinner label="Checking…" />}

            {!isLoading && data && (
              <Alert variant="success" title="Connected">
                Status: <strong>{data.status}</strong>
                {data.timestamp && (
                  <span style={{ display: 'block', marginTop: '0.25rem', fontSize: '0.875rem' }}>
                    {data.timestamp}
                  </span>
                )}
              </Alert>
            )}

            {!isLoading && apiError && (
              <Alert variant="error" title="Not connected">
                {apiError.message}
                <span style={{ display: 'block', marginTop: '0.5rem', fontSize: '0.875rem' }}>
                  Run your backend and expose <code>GET {env.apiBaseUrl}/health</code>, or update
                  the proxy in <code>vite.config.ts</code>.
                </span>
              </Alert>
            )}

            <div style={{ marginTop: '1rem' }}>
              <Button variant="secondary" onClick={() => void refetch()} disabled={isFetching}>
                <RefreshCw className="icon" aria-hidden />
                Retry
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
