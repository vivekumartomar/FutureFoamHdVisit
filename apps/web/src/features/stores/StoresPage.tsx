import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MESSAGES, type StoreDto } from '@hd-visit/shared';
import { useSession } from '../../app/useSession';
import { Grid, type Column } from '../../components/Grid';
import { ConfirmDialog } from '../../components/Modal';
import { useCollection } from '../../components/useCollection';
import { api } from '../auth/api';
import { StoreForm } from './StoreForm';
const columns: Column<StoreDto>[] = [
  { key: 'storeNumber', label: 'Store Number', value: (s) => s.storeNumber },
  { key: 'address', label: 'Address', value: (s) => s.address, width: 300 },
  { key: 'city', label: 'City', value: (s) => s.city, width: 220 },
  { key: 'stateCode', label: 'State Code', value: (s) => s.stateCode },
];
export function StoresPage() {
  const navigate = useNavigate(),
    session = useSession();
  const [search, setSearch] = useState(''),
    [applied, setApplied] = useState(''),
    [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false);
  const data = useCollection<StoreDto>(
      `/stores${applied ? `?search=${encodeURIComponent(applied)}` : ''}`,
    ),
    selected = data.rows.find((s) => s.id === data.selectedId);
  function saved(message: string) {
    setModal(null);
    setNotice(message);
    void data.reload();
  }
  async function remove() {
    if (!selected) return;
    setBusy(true);
    try {
      await api(`/stores/${selected.id}`, { method: 'DELETE' });
      saved(MESSAGES.deleted);
    } catch (e) {
      data.setError(e instanceof Error ? e.message : MESSAGES.invalid);
      setModal(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="resource-page">
      <h1 className="page-title">Stores</h1>
      {notice && (
        <div className="notification" role="status" aria-label="Notification">
          {notice}
          <button aria-label="Dismiss notification" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}
      <div className="toolbar">
        <button onClick={() => setModal('add')}>⊕ New</button>
        <button disabled={!selected} onClick={() => setModal('edit')}>
          ✎ Edit
        </button>
        <button
          disabled={!selected}
          onClick={() => selected && navigate(`/stores/${selected.id}/visits`)}
        >
          ☷ Store Visits
        </button>
        <button disabled={!selected} onClick={() => setModal('delete')}>
          ▢ Delete
        </button>
      </div>
      <form
        className="search-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (applied === search) void data.reload();
          else setApplied(search);
        }}
      >
        <label htmlFor="store-search">Search:</label>
        <input
          id="store-search"
          placeholder="Enter City / State / Address / Store Number"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit">Search</button>
        <button
          type="button"
          onClick={() => {
            setSearch('');
            if (!applied) void data.reload();
            else setApplied('');
          }}
        >
          Reset
        </button>
      </form>
      {data.error && (
        <p className="form-error" role="alert">
          {data.error}
        </p>
      )}
      {data.loading ? (
        <p role="status">Loading…</p>
      ) : (
        <Grid
          rows={data.rows}
          columns={columns}
          selectedId={data.selectedId}
          onSelect={data.setSelectedId}
        />
      )}
      {(modal === 'add' || modal === 'edit') && session.user && (
        <StoreForm
          {...(modal === 'edit' && selected ? { initial: selected } : {})}
          role={session.user.userLevel}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {modal === 'delete' && selected && (
        <ConfirmDialog
          message={MESSAGES.deleteStore}
          onCancel={() => setModal(null)}
          onConfirm={() => {
            void remove();
          }}
          busy={busy}
        />
      )}
    </section>
  );
}
