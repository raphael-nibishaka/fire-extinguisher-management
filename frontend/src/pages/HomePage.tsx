import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'

export function HomePage() {
  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">{env.appName}</h1>
        <p className="page__description">
          Replace this page with your project home screen. Configure the app name in{' '}
          <code>.env.local</code> and routes in <code>src/config/navigation.ts</code>.
        </p>
      </header>

      <Link to="/api-status">
        <Button>Check API connection</Button>
      </Link>
    </div>
  )
}
