import { FormNotification } from '../../components/Notification';
import { useEffect, useState } from 'react';
import {
  MESSAGES,
  isCountryCode,
  ROLES,
  ROLE_LABELS,
  type UserDto,
  type Role,
  type RepresentativeChoice,
} from '@hd-visit/shared';
import { api } from '../auth/api';
import { Modal } from '../../components/Modal';
import { TextInput, Field } from '../../components/Field';
import { MultiSelect } from '../../components/MultiSelect';
export function UserForm({
  initial,
  onClose,
  onSaved,
}: {
  initial?: UserDto;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [userId, setUserId] = useState(initial?.userId ?? ''),
    [userName, setUserName] = useState(initial?.userName ?? ''),
    [userLevel, setLevel] = useState<Role | ''>(initial?.userLevel ?? ''),
    [country, setCountry] = useState(initial?.country ?? ''),
    [representativeIds, setReps] = useState(initial?.representativeIds ?? []),
    [choices, setChoices] = useState<RepresentativeChoice[]>([]),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [levelTouched, setLevelTouched] = useState(false);
  useEffect(() => {
    let active = true;
    void api<RepresentativeChoice[]>('/lookups/reporting-representatives')
      .then((rows) => {
        if (active) setChoices(rows);
      })
      .catch(() => {
        if (active) setError('Representative choices could not be loaded.');
      });
    return () => {
      active = false;
    };
  }, []);
  const valid = Boolean(userId.trim()) && Boolean(userLevel) && isCountryCode(country);
  async function save() {
    setBusy(true);
    setError('');
    try {
      await api(initial ? `/users/${initial.id}` : '/users', {
        method: initial ? 'PATCH' : 'POST',
        body: JSON.stringify({
          userId,
          userName,
          userLevel,
          country,
          representativeIds: userLevel === 'SM' ? representativeIds : [],
        }),
      });
      onSaved(initial ? MESSAGES.saved : MESSAGES.userAdded);
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.invalid);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={initial ? 'Edit User' : 'Add User'}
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
      <TextInput label="User Id" required maxLength={50} value={userId} onValue={setUserId} />
      <TextInput label="User Name" maxLength={100} value={userName} onValue={setUserName} />
      <Field label="User Level">
        <select
          aria-label="User Level"
          aria-required="true"
          aria-invalid={levelTouched && !userLevel}
          title={levelTouched && !userLevel ? MESSAGES.required : undefined}
          value={userLevel}
          className={levelTouched && !userLevel ? 'invalid-field' : ''}
          onBlur={() => setLevelTouched(true)}
          onChange={(e) => setLevel(e.target.value as Role | '')}
        >
          <option value="">Select User Level</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>
      </Field>
      <TextInput
        label="Country"
        required
        maxLength={2}
        value={country}
        onValue={setCountry}
        validate={(v) => (v && !isCountryCode(v) ? MESSAGES.country : undefined)}
      />
      {userLevel === 'SM' && (
        <MultiSelect
          label="Reps"
          placeholder="Select Reps"
          value={representativeIds}
          onChange={setReps}
          choices={choices}
        />
      )}
      {error && <FormNotification message={error} onDismiss={() => setError('')} />}
    </Modal>
  );
}
