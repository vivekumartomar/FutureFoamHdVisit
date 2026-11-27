import { useEffect, useRef, useState } from 'react';
import { MESSAGES } from '@hd-visit/shared';
import { Field } from './Field';
function dateAt(year: number, month: number, day: number) {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}
export function DateField({
  value,
  onChange,
  today,
}: {
  value: string;
  onChange: (value: string) => void;
  today: string;
}) {
  const [open, setOpen] = useState(false),
    [touched, setTouched] = useState(false),
    [month, setMonth] = useState(() => new Date(`${value || today}T00:00:00Z`));
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, [open]);
  const year = month.getUTCFullYear(),
    index = month.getUTCMonth(),
    first = dateAt(year, index, 1),
    offset = first.getUTCDay();
  const error = touched
    ? !value
      ? MESSAGES.required
      : value > today
        ? MESSAGES.invalid
        : undefined
    : undefined;
  const next = dateAt(year, index + 1, 1)
    .toISOString()
    .slice(0, 10);
  function choose(date: string) {
    onChange(date);
    setOpen(false);
    ref.current?.querySelector('input')?.focus();
  }
  return (
    <Field label="Visit Date">
      <div
        ref={ref}
        className="date-control"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
      >
        <input
          type="date"
          aria-label="Visit Date"
          aria-required="true"
          aria-invalid={Boolean(error)}
          title={error}
          className={error ? 'invalid-field' : ''}
          value={value}
          max={today}
          onBlur={() => setTouched(true)}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="date-picker-toggle"
          aria-label="Open calendar"
          aria-expanded={open}
          onClick={() => {
            setMonth(new Date(`${value || today}T00:00:00Z`));
            setOpen(!open);
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M4 5h16v16H4zM8 2v6M16 2v6M4 10h16" />
          </svg>
        </button>
        {open && (
          <div className="calendar-popup" role="dialog" aria-label="Visit Date calendar">
            <div className="calendar-heading">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setMonth(dateAt(year, index - 1, 1))}
              >
                ‹
              </button>
              <span>
                {new Intl.DateTimeFormat('en-US', {
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                }).format(month)}
              </span>
              <button
                type="button"
                aria-label="Next month"
                disabled={next > today}
                onClick={() => setMonth(dateAt(year, index + 1, 1))}
              >
                ›
              </button>
            </div>
            <div className="calendar-grid">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                <span key={i} className="calendar-weekday">
                  {day}
                </span>
              ))}
              {Array.from({ length: 42 }, (_, cell) => {
                const date = dateAt(year, index, cell - offset + 1),
                  iso = date.toISOString().slice(0, 10),
                  outside = date.getUTCMonth() !== index;
                return (
                  <button
                    type="button"
                    key={iso}
                    aria-label={iso}
                    aria-pressed={iso === value}
                    disabled={iso > today}
                    className={`${outside ? 'calendar-outside ' : ''}${iso === value ? 'calendar-selected ' : ''}${iso === today ? 'calendar-today' : ''}`}
                    onClick={() => choose(iso)}
                  >
                    {date.getUTCDate()}
                  </button>
                );
              })}
            </div>
            <button type="button" className="calendar-today-button" onClick={() => choose(today)}>
              Today
            </button>
          </div>
        )}
      </div>
    </Field>
  );
}
