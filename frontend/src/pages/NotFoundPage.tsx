import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="page" style={{ textAlign: 'center', paddingBlock: '4rem' }}>
      <p className="page__title" style={{ fontSize: '3rem', margin: 0 }}>
        404
      </p>
      <h1 className="page__title">Page not found</h1>
      <p className="page__description">This route is not defined.</p>
      <Link to="/" style={{ display: 'inline-block', marginTop: '1.5rem' }}>
        <Button variant="secondary">
          <ArrowLeft className="icon" aria-hidden />
          Home
        </Button>
      </Link>
    </div>
  )
}
