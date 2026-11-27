import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { MESSAGES, type UserDto } from '@hd-visit/shared';
import { useSession } from '../../app/useSession';
import { Grid, type Column } from '../../components/Grid';
import { ConfirmDialog } from '../../components/Modal';
import { useCollection } from '../../components/useCollection';
import { api } from '../auth/api';
import { UserForm } from './UserForm';
const columns: Column<UserDto>[] = [
  { key: 'userId', label: 'User Id', value: (u) => u.userId, width: 220 },
  { key: 'userName', label: 'User Name', value: (u) => u.userName ?? '', width: 250 },
  { key: 'userLevel', label: 'User Level', value: (u) => u.userLevel, width: 160 },
  { key: 'country', label: 'Country', value: (u) => u.country, width: 120 },
];
export function UsersPage() {
  const session = useSession();
  if (session.user?.userLevel !== 'A') return <Navigate to="/stores" replace />;
  return <UsersList />;
}
function UsersList() {
  const data = useCollection<UserDto>('/users'),
    [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    selected = data.rows.find((u) => u.id === data.selectedId);
  function saved(message: string) {
    setModal(null);
    setNotice(message);
    void data.reload();
  }
  async function remove() {
    if (!selected) return;
    setBusy(true);
    try {
      await api(`/users/${selected.id}`, { method: 'DELETE' });
      saved(MESSAGES.userDeleted);
    } catch (e) {
      setModal(null);
      data.setError(e instanceof Error ? e.message : MESSAGES.invalid);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="resource-page">
      <h1 className="page-title">Users</h1>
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
        <button disabled={!selected} onClick={() => setModal('delete')}>
          ▢ Delete
        </button>
      </div>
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
      {(modal === 'add' || modal === 'edit') && (
        <UserForm
          {...(modal === 'edit' && selected ? { initial: selected } : {})}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {modal === 'delete' && selected && (
        <ConfirmDialog
          message={MESSAGES.deleteUser}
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
