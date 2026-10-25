import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

// <Select label="Priority" value={v} onChange={...} options={[{ value, label }]} />
// - `placeholder` adds a first option with an empty value.
// - Instead of `options`, you may pass <option> elements as children.
const Select = forwardRef(function Select(
  {
    label,
    error,
    hint,
    options,
    placeholder,
    id,
    required = false,
    className = '',
    containerClassName = '',
    children,
    ...props
  },
  ref
) {
  const autoId = useId();
  const selectId = id || autoId;
  const messageId = `${selectId}-message`;
  const hasMessage = Boolean(error || hint);

  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-slate-200">
          {label}
          {required && <span className="ml-0.5 text-red-400" aria-hidden="true">*</span>}
        </label>
      )}

      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className={['input-base appearance-none pr-10', error ? 'input-error' : '', className]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options
            ? options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
      </div>

      {error ? (
        <p id={messageId} role="alert" className="mt-1.5 text-xs text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export default Select;