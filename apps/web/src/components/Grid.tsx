import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
export interface Column<T> {
  key: string;
  label: string;
  group?: string;
  value: (row: T) => string | number | boolean;
  render?: (row: T) => ReactNode;
  width?: number;
  numeric?: boolean;
}
interface Menu {
  key: string;
  group?: string;
  x: number;
  y: number;
}
export function Grid<T extends { id: string }>({
  rows,
  columns,
  selectedId,
  onSelect,
  emptyMessage = 'No matching records found.',
}: {
  rows: T[];
  columns: Column<T>[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  emptyMessage?: string;
}) {
  const [hidden, setHidden] = useState<Set<string>>(new Set()),
    [menu, setMenu] = useState<Menu | null>(null),
    [sort, setSort] = useState<{ keys: string[]; direction: 1 | -1 } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    function close(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenu(null);
    }
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [menu]);
  const visible = columns.filter((c) => !hidden.has(c.key));
  const sorted = useMemo(() => {
    if (!sort) return rows;
    return [...rows].sort((a, b) => {
      for (const key of sort.keys) {
        const col = columns.find((c) => c.key === key);
        if (!col) continue;
        const x = col.value(a),
          y = col.value(b);
        const result = col.numeric
          ? Number(x) - Number(y)
          : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' });
        if (result) return result * sort.direction;
      }
      return a.id.localeCompare(b.id);
    });
  }, [rows, columns, sort]);
  const grouped = columns.some((c) => c.group);
  const headers: {
    label: string;
    key: string;
    group?: string;
    span: number;
    column?: Column<T>;
  }[] = [];
  for (const col of visible) {
    const previous = headers.at(-1);
    if (col.group && previous?.group === col.group) previous.span++;
    else
      headers.push({
        label: col.group ?? col.label,
        key: col.group ?? col.key,
        ...(col.group ? { group: col.group } : { column: col }),
        span: 1,
      });
  }
  function toggle(keys: string[]) {
    setHidden((old) => {
      const next = new Set(old),
        show = keys.every((k) => old.has(k));
      for (const key of keys) {
        if (show) next.delete(key);
        else next.add(key);
      }
      return next;
    });
  }
  function arrow(label: string, key: string, group?: string) {
    return (
      <button
        className="column-arrow"
        type="button"
        aria-label={`Column controls: ${label}`}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setMenu({
            key,
            ...(group ? { group } : {}),
            x: Math.min(rect.left, window.innerWidth - 600),
            y: Math.min(rect.bottom, window.innerHeight - 330),
          });
        }}
      >
        ▾
      </button>
    );
  }
  const groups = [...new Set(columns.map((c) => c.group).filter((v): v is string => Boolean(v)))];
  return (
    <div className="grid-scroll">
      {!visible.length && (
        <button type="button" onClick={() => setHidden(new Set())}>
          Columns
        </button>
      )}
      <table className="frs-grid">
        <thead>
          <tr>
            {headers.map((h) => (
              <th
                key={h.key}
                colSpan={h.span}
                rowSpan={grouped && !h.group ? 2 : 1}
                style={{ minWidth: h.column?.width ?? 90 }}
              >
                {h.label}
                {arrow(h.label, h.key, h.group)}
              </th>
            ))}
          </tr>
          {grouped && (
            <tr>
              {visible
                .filter((c) => c.group)
                .map((c) => (
                  <th key={c.key} style={{ minWidth: c.width ?? 85 }}>
                    {c.label}
                    {arrow(c.label, c.key)}
                  </th>
                ))}
            </tr>
          )}
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={row.id}
              aria-selected={row.id === selectedId}
              className={row.id === selectedId ? 'selected-row' : ''}
              tabIndex={0}
              onClick={() => onSelect(row.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(row.id);
                }
              }}
            >
              {visible.map((c) => (
                <td key={c.key}>{c.render ? c.render(row) : String(c.value(row))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="grid-empty">{emptyMessage}</p>}
      {menu &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="column-menu"
            style={{ left: Math.max(0, menu.x), top: Math.max(0, menu.y) }}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setSort({
                  keys: menu.group
                    ? columns.filter((c) => c.group === menu.group).map((c) => c.key)
                    : [menu.key],
                  direction: 1,
                });
                setMenu(null);
              }}
            >
              ↑ Sort Ascending
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setSort({
                  keys: menu.group
                    ? columns.filter((c) => c.group === menu.group).map((c) => c.key)
                    : [menu.key],
                  direction: -1,
                });
                setMenu(null);
              }}
            >
              ↓ Sort Descending
            </button>
            <div className="columns-choice">
              <button type="button" role="menuitem" aria-haspopup="menu">
                Columns
              </button>
              <div className="columns-options">
                {columns
                  .filter((c) => !c.group)
                  .map((c) => (
                    <label key={c.key}>
                      <input
                        type="checkbox"
                        checked={!hidden.has(c.key)}
                        onChange={() => toggle([c.key])}
                      />
                      {c.label}
                    </label>
                  ))}
                {groups.map((group) => (
                  <div key={group} className="column-group-choice">
                    <label>
                      <input
                        type="checkbox"
                        checked={columns.some((c) => c.group === group && !hidden.has(c.key))}
                        onChange={() =>
                          toggle(columns.filter((c) => c.group === group).map((c) => c.key))
                        }
                      />
                      {group}
                    </label>
                    <div className="column-children">
                      {columns
                        .filter((c) => c.group === group)
                        .map((c) => (
                          <label key={c.key}>
                            <input
                              type="checkbox"
                              checked={!hidden.has(c.key)}
                              onChange={() => toggle([c.key])}
                            />
                            {c.label}
                          </label>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
