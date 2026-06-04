import {
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
} from 'react'

const fieldClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 disabled:cursor-not-allowed disabled:bg-slate-100'

type FieldShellProps = {
  label: string
  required?: boolean
  hint?: string
  children: (id: string) => ReactNode
}

function FieldShell({ label, required, hint, children }: FieldShellProps) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-brand-red">*</span>}
      </label>
      {children(id)}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
}

export function TextField({ label, hint, required, className = '', ...props }: TextFieldProps) {
  return (
    <FieldShell label={label} required={required} hint={hint}>
      {(id) => <input id={id} required={required} className={`${fieldClass} ${className}`} {...props} />}
    </FieldShell>
  )
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  hint?: string
  children: ReactNode
}

export function SelectField({ label, hint, required, children, className = '', ...props }: SelectFieldProps) {
  return (
    <FieldShell label={label} required={required} hint={hint}>
      {(id) => (
        <select id={id} required={required} className={`${fieldClass} ${className}`} {...props}>
          {children}
        </select>
      )}
    </FieldShell>
  )
}

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  hint?: string
}

export function TextAreaField({ label, hint, required, className = '', ...props }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} required={required} hint={hint}>
      {(id) => (
        <textarea id={id} required={required} className={`${fieldClass} ${className}`} rows={3} {...props} />
      )}
    </FieldShell>
  )
}
