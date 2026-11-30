import type { ReactNode } from 'react'

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[15px] text-muted">{label}</span>
      {children}
      {error ? (
        <span className="text-[14px] text-plate-yellow">{error}</span>
      ) : (
        hint && <span className="text-[14px] text-muted">{hint}</span>
      )}
    </label>
  )
}

export function NumberInput({
  value,
  onChange,
  suffix,
  placeholder,
  decimals = false,
  invalid = false,
}: {
  value: string
  onChange: (value: string) => void
  suffix?: string
  placeholder?: string
  decimals?: boolean
  invalid?: boolean
}) {
  return (
    <div
      className={`flex items-center rounded-lg border bg-iron-2 px-4 focus-within:border-muted ${
        invalid ? 'border-plate-yellow' : 'border-transparent'
      }`}
    >
      <input
        type="text"
        inputMode={decimals ? 'decimal' : 'numeric'}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent py-3 text-[17px] tabular-nums outline-none placeholder:text-muted/60"
      />
      {suffix && <span className="pl-2 text-muted">{suffix}</span>}
    </div>
  )
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { id: T; label: string }[]
  value: T | ''
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-[15px] text-muted">{label}</legend>
      <div className="flex rounded-lg bg-iron-2 p-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`flex-1 rounded-md py-2.5 text-[15px] ${
              value === o.id ? 'bg-chalk font-semibold text-iron' : 'text-chalk'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function ChoiceList<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { id: T; label: string }[]
  value: T | ''
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1.5 text-[15px] text-muted">{label}</legend>
      <div className="overflow-hidden rounded-lg bg-iron-2">
        {options.map((o, i) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`flex w-full items-center justify-between px-4 py-3 text-left text-[16px] ${
              i > 0 ? 'border-t border-iron-3' : ''
            }`}
          >
            <span>{o.label}</span>
            <span
              aria-hidden="true"
              className={`size-5 rounded-full border-2 ${
                value === o.id ? 'border-chalk bg-chalk shadow-[inset_0_0_0_3px_var(--color-iron-2)]' : 'border-iron-3'
              }`}
            />
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function PrimaryButton({
  children,
  onClick,
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="w-full rounded-2xl bg-chalk py-3.5 text-[17px] font-semibold text-iron active:opacity-80"
    >
      {children}
    </button>
  )
}
