import { FormNotification } from '../../components/Notification';
import { DateField } from '../../components/DateField';
import { useEffect, useState } from 'react';
import {
  MESSAGES,
  STOCK_PRODUCTS,
  SAMPLE_CONDITIONS,
  emptyStockItems,
  type VisitDto,
  type StoreDto,
  type SampleCondition,
} from '@hd-visit/shared';
import { api } from '../auth/api';
import { Modal } from '../../components/Modal';
import { Field, TextInput } from '../../components/Field';
function businessToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
export function VisitForm({
  initial,
  storeId,
  onClose,
  onSaved,
}: {
  initial?: VisitDto;
  storeId?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [selectedStoreId, setSelectedStoreId] = useState(storeId ?? ''),
    [stores, setStores] = useState<StoreDto[]>([]);

  const [visitDate, setDate] = useState(initial?.visitDate ?? businessToday()),
    [stock, setStock] = useState(initial?.stockItems ?? emptyStockItems()),
    [installed, setInstalled] = useState(
      initial?.installedProducts ?? { lifeProof: '0', tempur: '0', stepAhead: '0' },
    ),
    [conditions, setConditions] = useState(
      initial?.sampleConditions ?? {
        deckBoards: 'No' as SampleCondition,
        swingArm: 'No' as SampleCondition,
      },
    ),
    [comments, setComments] = useState(initial?.comments ?? ''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (initial || storeId) return;
    let active = true;
    void api<StoreDto[]>('/stores')
      .then((rows) => {
        if (active) setStores(rows);
      })
      .catch((error: unknown) => {
        if (active) setError(error instanceof Error ? error.message : MESSAGES.invalid);
      });
    return () => {
      active = false;
    };
  }, [initial, storeId]);
  const numeric = (v: string) => v === '' || /^-?\d{1,8}(\.\d{1,2})?$/.test(v);
  const valid =
    Boolean(visitDate) &&
    visitDate <= businessToday() &&
    stock.every((v) => numeric(v.price)) &&
    Object.values(installed).every(numeric) &&
    (Boolean(initial) || Boolean(selectedStoreId));
  async function save() {
    setBusy(true);
    setError('');
    try {
      await api(initial ? `/visits/${initial.id}` : '/visits', {
        method: initial ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...(initial ? {} : { storeId: selectedStoreId }),
          visitDate,
          stockItems: stock,
          installedProducts: installed,
          sampleConditions: conditions,
          comments,
        }),
      });
      onSaved(initial ? MESSAGES.saved : MESSAGES.visitAdded);
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.invalid);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={initial ? 'Edit Visit' : 'Add Visit'}
      kind="visit"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={!valid || busy}
            onClick={() => {
              void save();
            }}
          >
            Save
          </button>
          <button type="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
        </>
      }
    >
      {!initial && !storeId && (
        <Field label="Store">
          <select
            aria-label="Store"
            aria-required="true"
            value={selectedStoreId}
            onChange={(e) => setSelectedStoreId(e.target.value)}
          >
            <option value="">Select Store</option>
            {stores.map((store) => (
              <option key={store.id} value={store.id}>
                {store.storeNumber} — {store.city}
              </option>
            ))}
          </select>
        </Field>
      )}
      <DateField value={visitDate} onChange={setDate} today={businessToday()} />
      <fieldset className="visit-section">
        <legend>In-Store Stock Products</legend>
        <div className="stock-form-header">
          <span>Item</span>
          <span>In Stock?</span>
          <span>Price</span>
        </div>
        {STOCK_PRODUCTS.map((product) => {
          const item = stock.find((s) => s.productCode === product.code)!;
          return (
            <div className="stock-form-row" key={product.code}>
              <span>{product.label}:</span>
              <input
                type="checkbox"
                aria-label={`${product.label} – In Stock?`}
                checked={item.inStock}
                onChange={(e) =>
                  setStock((old) =>
                    old.map((s) =>
                      s.productCode === product.code ? { ...s, inStock: e.target.checked } : s,
                    ),
                  )
                }
              />
              <input
                type="number"
                step="0.01"
                aria-label={`${product.label} – Price`}
                value={item.price}
                onChange={(e) =>
                  setStock((old) =>
                    old.map((s) =>
                      s.productCode === product.code ? { ...s, price: e.target.value } : s,
                    ),
                  )
                }
              />
            </div>
          );
        })}
      </fieldset>
      <fieldset className="visit-section">
        <legend>Install Products</legend>
        {(
          [
            { key: 'lifeProof', label: 'Life Proof' },
            { key: 'tempur', label: 'Tempur' },
            { key: 'stepAhead', label: 'Step Ahead' },
          ] as const
        ).map(({ key, label }) => (
          <TextInput
            key={key}
            label={label}
            type="number"
            step="0.01"
            value={installed[key]}
            onValue={(v) => setInstalled((old) => ({ ...old, [key]: v }))}
            validate={(v) => (numeric(v) ? undefined : MESSAGES.invalid)}
          />
        ))}
      </fieldset>
      <fieldset className="visit-section">
        <legend>Conditions of samples</legend>
        {(
          [
            { key: 'deckBoards', label: 'Deck Boards' },
            { key: 'swingArm', label: 'Swing Arm' },
          ] as const
        ).map(({ key, label }) => (
          <Field key={key} label={label}>
            <select
              aria-label={label}
              value={conditions[key]}
              onChange={(e) =>
                setConditions((old) => ({ ...old, [key]: e.target.value as SampleCondition }))
              }
            >
              {SAMPLE_CONDITIONS.map((condition) => (
                <option key={condition}>{condition}</option>
              ))}
            </select>
          </Field>
        ))}
      </fieldset>
      <Field label="Comments">
        <textarea
          aria-label="Comments"
          maxLength={500}
          value={comments}
          onChange={(e) => setComments(e.target.value)}
        />
      </Field>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </Modal>
  );
}
