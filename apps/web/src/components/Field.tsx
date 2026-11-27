import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { MESSAGES } from '@hd-visit/shared';
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="form-row" data-field={label}>
      <span className="field-label">{label}:</span>
      <div className="field-control">{children}</div>
    </div>
  );
}
export function TextInput({
  label,
  value,
  onValue,
  required = false,
  validate,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string;
  value: string;
  onValue: (value: string) => void;
  validate?: (value: string) => string | undefined;
}) {
  const [touched, setTouched] = useState(false),
    id = useId();
  const error = touched
    ? !value.trim() && required
      ? MESSAGES.required
      : validate?.(value)
    : undefined;
  return (
    <Field label={label}>
      <input
        {...props}
        id={id}
        aria-label={label}
        value={value}
        aria-required={required}
        aria-invalid={Boolean(error)}
        title={error}
        className={error ? 'invalid-field' : ''}
        onChange={(e) => onValue(e.target.value)}
        onBlur={() => setTouched(true)}
      />
    </Field>
  );
}
