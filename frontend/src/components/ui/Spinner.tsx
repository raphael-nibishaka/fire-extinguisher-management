import { Loader2 } from 'lucide-react'

type SpinnerProps = {
  label?: string
}

export function Spinner({ label = 'Loading' }: SpinnerProps) {
  return (
    <div className="spinner" role="status">
      <Loader2 className="spinner__icon" aria-hidden />
      <span>{label}</span>
    </div>
  )
}
