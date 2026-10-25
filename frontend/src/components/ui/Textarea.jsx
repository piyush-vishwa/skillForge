import { forwardRef, useId } from 'react';

// <Textarea label="Content" value={v} onChange={...} maxLength={10000} showCount />
// `showCount` needs a controlled `value` and a `maxLength`.
const Textarea = forwardRef(function Textarea(
  {
    label,
    error,
    hint,
    id,
    required = false,
    rows = 4,
    showCount = false,
    className = '',
    containerClassName = '',
    ...props
  },
  ref
) {
  const autoId = useId();
  const textareaId = id || autoId;
  const messageId = `${textareaId}-message`;
  const hasMessage = Boolean(error || hint);
  const length = typeof props.value === 'string' ? props.value.length : 0;

  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={textareaId} className="mb-1.5 block text-sm font-medium text-slate-200">
          {label}
          {required && <span className="ml-0.5 text-red-400" aria-hidden="true">*</span>}
        </label>
      )}

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={hasMessage ? messageId : undefined}
        className={['input-base resize-y', error ? 'input-error' : '', className]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />

      <div className="mt-1.5 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {error ? (
            <p id={messageId} role="alert" className="text-xs text-red-400">
              {error}
            </p>
          ) : hint ? (
            <p id={messageId} className="text-xs text-slate-500">
              {hint}
            </p>
          ) : null}
        </div>
        {showCount && props.maxLength ? (
          <span className="shrink-0 text-xs tabular-nums text-slate-500">
            {length}/{props.maxLength}
          </span>
        ) : null}
      </div>
    </div>
  );
});

export default Textarea;