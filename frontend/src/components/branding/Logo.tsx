import { branding } from '@/config/branding'

type LogoProps = {
  width?: number
  className?: string
}

export function Logo({ width = 180, className = '' }: LogoProps) {
  return (
    <img
      src={branding.logoUrl}
      alt={branding.logoAlt}
      width={width}
      className={`mx-auto h-auto ${className}`}
      decoding="async"
    />
  )
}
