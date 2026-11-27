import { useState } from 'react';
import type { RepresentativeChoice } from '@hd-visit/shared';
import { Field } from './Field';
export function MultiSelect({
  label,
  placeholder,
  value,
  onChange,
  choices,
  paged = false,
  onRefresh,
}: {
  label: string;
  placeholder: string;
  value: string[];
  onChange: (value: string[]) => void;
  choices: RepresentativeChoice[];
  paged?: boolean;
  onRefresh?: () => void;
}) {
  const [open, setOpen] = useState(false),
    [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(choices.length / 10));
  const rows = paged ? choices.slice((page - 1) * 10, page * 10) : choices;
  return (
    <Field label={label}>
      <div className="multi-select">
        <div className="multi-select-value">
          {value.map((id) => (
            <span className="selection-chip" key={id}>
              {choices.find((c) => c.id === id)?.label ?? id}
              <button
                type="button"
                aria-label={`Remove ${choices.find((c) => c.id === id)?.label ?? id}`}
                onClick={() => onChange(value.filter((v) => v !== id))}
              >
                ×
              </button>
            </span>
          ))}
          <button
            type="button"
            className="multi-select-open"
            aria-label={placeholder}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {!value.length && placeholder}
            <span aria-hidden="true">▾</span>
          </button>
        </div>
        {open && (
          <div className="multi-select-popup">
            <div role="listbox" aria-label={label} aria-multiselectable="true">
              {rows.map((choice) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={value.includes(choice.id)}
                  key={choice.id}
                  onClick={() =>
                    onChange(
                      value.includes(choice.id)
                        ? value.filter((v) => v !== choice.id)
                        : [...value, choice.id],
                    )
                  }
                >
                  {choice.label}
                </button>
              ))}
            </div>
            {paged && (
              <div className="picker-paging">
                <button
                  type="button"
                  aria-label="First page"
                  disabled={page === 1}
                  onClick={() => setPage(1)}
                >
                  «
                </button>
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  ‹
                </button>
                <span>
                  Page {page} of {pages}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page === pages}
                  onClick={() => setPage(page + 1)}
                >
                  ›
                </button>
                <button
                  type="button"
                  aria-label="Last page"
                  disabled={page === pages}
                  onClick={() => setPage(pages)}
                >
                  »
                </button>
                <button
                  type="button"
                  aria-label="Refresh"
                  onClick={() => {
                    setPage(1);
                    onRefresh?.();
                  }}
                >
                  ↻
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Field>
  );
}
