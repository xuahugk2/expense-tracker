import { useId } from 'react'

export default function MoneyInput(props: {
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
}) {
  const id = useId()
  const errId = `${id}-error`
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? errId : undefined}
      />
      {props.error && <p id={errId} className="error">{props.error}</p>}
    </div>
  )
}
