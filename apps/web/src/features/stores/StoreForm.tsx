import { FormNotification } from '../../components/Notification';
import { useEffect, useState } from 'react';
import { MESSAGES, type Role, type StoreDto, type RepresentativeChoice } from '@hd-visit/shared';
import { api } from '../auth/api';
import { Modal } from '../../components/Modal';
import { TextInput } from '../../components/Field';
import { MultiSelect } from '../../components/MultiSelect';
export function StoreForm({
  initial,
  role,
  onClose,
  onSaved,
}: {
  initial?: StoreDto;
  role: Role;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [values, setValues] = useState({
    storeNumber: initial?.storeNumber ?? '',
    address: initial?.address ?? '',
    city: initial?.city ?? '',
    stateCode: initial?.stateCode ?? '',
  });
  const [representativeIds, setReps] = useState(initial?.representativeIds ?? []),
    [choices, setChoices] = useState<RepresentativeChoice[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [choiceRevision, setChoiceRevision] = useState(0);
  const assignments = !(initial && role === 'SM');
  useEffect(() => {
    if (!assignments) return;
    let active = true;
    async function load() {
      const all: RepresentativeChoice[] = [];
      for (let page = 1; ; page++) {
        const rows = await api<RepresentativeChoice[]>(
          `/lookups/store-representatives?page=${page}&pageSize=100`,
        );
        all.push(...rows);
        if (rows.length < 100) break;
      }
      if (active) setChoices(all);
    }
    void load().catch(() => {
      if (active) setError('User choices could not be loaded.');
    });
    return () => {
      active = false;
    };
  }, [assignments, choiceRevision]);
  const valid =
    /^\d{1,20}$/.test(values.storeNumber) &&
    Boolean(values.address.trim()) &&
    Boolean(values.city.trim()) &&
    /^[a-z]{2}$/i.test(values.stateCode);
  async function save() {
    setBusy(true);
    setError('');
    try {
      await api(initial ? `/stores/${initial.id}` : '/stores', {
        method: initial ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...values, ...(assignments ? { representativeIds } : {}) }),
      });
      onSaved(initial ? MESSAGES.saved : MESSAGES.storeAdded);
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.invalid);
    } finally {
      setBusy(false);
    }
  }
  const update = (key: keyof typeof values) => (value: string) =>
    setValues((old) => ({ ...old, [key]: value }));
  return (
    <Modal
      title={initial ? 'Edit Store' : 'Add Store'}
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
            {initial ? 'Edit' : 'Add'}
          </button>
          <button type="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
        </>
      }
    >
      <TextInput
        label="Store Number"
        required
        maxLength={20}
        inputMode="numeric"
        value={values.storeNumber}
        onValue={update('storeNumber')}
        validate={(v) => (v && !/^\d+$/.test(v) ? MESSAGES.number : undefined)}
      />
      <TextInput
        label="Address"
        required
        maxLength={255}
        value={values.address}
        onValue={update('address')}
      />
      <TextInput
        label="City"
        required
        maxLength={100}
        value={values.city}
        onValue={update('city')}
      />
      <TextInput
        label="State Code"
        required
        maxLength={2}
        value={values.stateCode}
        onValue={update('stateCode')}
        validate={(v) => (v && !/^[a-z]{2}$/i.test(v) ? MESSAGES.state : undefined)}
      />
      {assignments && (
        <MultiSelect
          label="Users"
          placeholder="Select Users"
          value={representativeIds}
          onChange={setReps}
          choices={choices}
          paged
          onRefresh={() => setChoiceRevision((value) => value + 1)}
        />
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </Modal>
  );
}
