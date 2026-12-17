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
    <label className="flex flex-col gap-2">
      <span className="label">{label}</span>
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
      className={`flex h-[54px] items-center rounded-2xl border bg-iron-2 px-4 transition-colors focus-within:border-iron-4 focus-within:bg-iron-3 ${
        invalid ? 'border-plate-yellow' : 'border-transparent'
      }`}
    >
      <input
        type="text"
        inputMode={decimals ? 'decimal' : 'numeric'}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="numeral min-w-0 flex-1 bg-transparent text-[24px] outline-none placeholder:text-faint"
      />
      {suffix && <span className="pl-2 text-[15px] text-muted">{suffix}</span>}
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
      <legend className="label mb-2">{label}</legend>
      <div className="flex rounded-full bg-iron-2 p-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`flex-1 rounded-full py-2.5 text-[15px] transition-colors duration-200 ${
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
      <legend className="label mb-2">{label}</legend>
      <div className="overflow-hidden rounded-2xl bg-iron-2">
        {options.map((o, i) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`flex w-full items-center justify-between px-4 py-3.5 text-left text-[16px] active:bg-iron-3 ${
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
      className="press h-[58px] w-full rounded-full bg-chalk text-[17px] font-bold text-iron shadow-[0_8px_24px_-10px_rgb(243_240_232/0.45)]"
    >
      {children}
    </button>
  )
}
