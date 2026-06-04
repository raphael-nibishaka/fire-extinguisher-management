import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import type { ReactNode } from 'react'

type AlertVariant = 'info' | 'success' | 'error'

type AlertProps = {
  variant?: AlertVariant
  title?: string
  children: ReactNode
}

const icons = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
} as const

export function Alert({ variant = 'info', title, children }: AlertProps) {
  const Icon = icons[variant]

  return (
    <div className={`alert alert--${variant}`} role="alert">
      <Icon className="icon" aria-hidden />
      <div>
        {title && <p className="alert__title">{title}</p>}
        <div className="alert__body">{children}</div>
      </div>
    </div>
  )
}
