import type { ReactNode } from 'react'

type CardProps = {
  title?: string
  description?: string
  children: ReactNode
  className?: string
}

export function Card({ title, description, children, className = '' }: CardProps) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || description) && (
        <header className="card__header">
          {title && <h2 className="card__title">{title}</h2>}
          {description && <p className="card__description">{description}</p>}
        </header>
      )}
      <div className="card__body">{children}</div>
    </section>
  )
}
