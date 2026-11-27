import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { MESSAGES, STOCK_PRODUCTS, type VisitDto } from '@hd-visit/shared';
import { Grid, type Column } from '../../components/Grid';
import { ConfirmDialog } from '../../components/Modal';
import { useCollection } from '../../components/useCollection';
import { api } from '../auth/api';
import { VisitForm } from './VisitForm';
import { UploadImage, ImageViewer } from './Images';
const columns: Column<VisitDto>[] = [
  { key: 'date', label: 'Date', value: (v) => v.visitDate },
  { key: 'salesRep', label: 'Sales Rep', value: (v) => v.salesRep, width: 130 },
  { key: 'storeNumber', label: 'Store#', value: (v) => v.store.storeNumber },
  { key: 'city', label: 'City', value: (v) => v.store.city, width: 150 },
  { key: 'state', label: 'State', value: (v) => v.store.stateCode },
  ...STOCK_PRODUCTS.flatMap((product): Column<VisitDto>[] => [
    {
      key: `${product.code}.price`,
      label: product.label,
      group: 'In-Store Stock Products',
      value: (v) => v.stockItems.find((s) => s.productCode === product.code)?.price ?? '0.00',
      numeric: true,
    },
    {
      key: `${product.code}.inStock`,
      label: 'In Stock?',
      group: 'In-Store Stock Products',
      value: (v) =>
        v.stockItems.find((s) => s.productCode === product.code)?.inStock ? 'Yes' : 'No',
    },
  ]),
  {
    key: 'lifeProof',
    label: 'Life Proof',
    group: 'Install Products',
    value: (v) => v.installedProducts.lifeProof,
    numeric: true,
  },
  {
    key: 'tempur',
    label: 'Tempur',
    group: 'Install Products',
    value: (v) => v.installedProducts.tempur,
    numeric: true,
  },
  {
    key: 'installedStepAhead',
    label: 'Step Ahead',
    group: 'Install Products',
    value: (v) => v.installedProducts.stepAhead,
    numeric: true,
  },
  {
    key: 'deckBoards',
    label: 'Deck Boards',
    group: 'Conditions of samples',
    value: (v) => v.sampleConditions.deckBoards,
  },
  {
    key: 'swingArm',
    label: 'Swing Arm',
    group: 'Conditions of samples',
    value: (v) => v.sampleConditions.swingArm,
  },
  { key: 'comments', label: 'Comments', value: (v) => v.comments, width: 220 },
];
export function VisitsPage() {
  const { storeId } = useParams<{ storeId: string }>();
  const [search, setSearch] = useState(''),
    [applied, setApplied] = useState(''),
    [modal, setModal] = useState<'add' | 'edit' | 'delete' | 'upload' | 'view' | null>(null),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false);
  const data = useCollection<VisitDto>(
      `${storeId ? `/stores/${storeId}/visits` : '/visits'}${applied ? `?search=${encodeURIComponent(applied)}` : ''}`,
    ),
    selected = data.rows.find((v) => v.id === data.selectedId);
  function saved(message: string) {
    setModal(null);
    setNotice(message);
    void data.reload();
  }
  async function remove() {
    if (!selected) return;
    setBusy(true);
    try {
      await api(`/visits/${selected.id}`, { method: 'DELETE' });
      saved(MESSAGES.deleted);
    } catch (e) {
      setModal(null);
      data.setError(e instanceof Error ? e.message : MESSAGES.invalid);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="resource-page">
      <h1 className="page-title">Store Visits</h1>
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
        <button disabled={!selected?.imageCount} onClick={() => setModal('view')}>
          ▧ View Images
        </button>
        <button disabled={!selected} onClick={() => setModal('upload')}>
          ↑ Upload Images
        </button>
        <button disabled={!selected} onClick={() => setModal('edit')}>
          ✎ Edit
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
        <label htmlFor="visit-search">Search:</label>
        <input
          id="visit-search"
          placeholder="Enter City / State / Address"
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
        <p role="alert" className="form-error">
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
          emptyMessage={storeId && !applied ? MESSAGES.noVisits : MESSAGES.noMatches}
        />
      )}
      {modal === 'add' && (
        <VisitForm
          {...(storeId ? { storeId } : {})}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {modal === 'edit' && selected && (
        <VisitForm initial={selected} onClose={() => setModal(null)} onSaved={saved} />
      )}
      {modal === 'delete' && selected && (
        <ConfirmDialog
          message={MESSAGES.deleteVisit}
          onCancel={() => setModal(null)}
          onConfirm={() => {
            void remove();
          }}
          busy={busy}
        />
      )}
      {modal === 'upload' && selected && (
        <UploadImage visit={selected} onClose={() => setModal(null)} onSaved={saved} />
      )}
      {modal === 'view' && selected && (
        <ImageViewer
          visit={selected}
          onClose={() => {
            setModal(null);
            void data.reload();
          }}
          onNotice={setNotice}
        />
      )}
    </section>
  );
}
