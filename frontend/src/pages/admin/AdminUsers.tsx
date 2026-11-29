import { useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import type { AdminUser, UserPatch } from '../../api/types';
import { useAuth } from '../../context/AuthContext';

const PAGE_SIZE = 10;

interface Draft {
  name: string;
  email: string;
  role: 'user' | 'admin';
  active: 'active' | 'inactive';
  password: string;
}

function toDraft(u: AdminUser): Draft {
  return { name: u.name, email: u.email, role: u.Role, active: u.active, password: '' };
}

export default function AdminUsers() {
  const { user: me } = useAuth();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [version, setVersion] = useState(0);

  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    api
      .users({ page, limit: PAGE_SIZE, keyword }, controller.signal)
      .then((res) => {
        setUsers(res.data);
        setTotal(res.total ?? res.data.length);
        setStatus('ready');
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(e));
        setStatus('error');
      });
    return () => controller.abort();
  }, [page, keyword, version]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setKeyword(search.trim());
  }

  function startEdit(u: AdminUser) {
    setEditing(u);
    setDraft(toDraft(u));
    setNotice(null);
  }

  function stopEdit() {
    setEditing(null);
    setDraft(null);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || !draft) return;
    // Send only what changed so untouched fields are never re-validated.
    const patch: UserPatch = {};
    if (draft.name.trim() !== editing.name) patch.name = draft.name.trim();
    if (draft.email.trim() !== editing.email) patch.email = draft.email.trim();
    if (draft.role !== editing.Role) patch.role = draft.role;
    if (draft.active !== editing.active) patch.active = draft.active;
    if (draft.password) patch.password = draft.password;
    if (Object.keys(patch).length === 0) {
      stopEdit();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await api.updateUser(editing._id, patch);
      setNotice({ ok: true, text: `Updated ${draft.name.trim()}.` });
      stopEdit();
      setVersion((v) => v + 1);
    } catch (e) {
      setNotice({ ok: false, text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  async function remove(u: AdminUser) {
    if (!window.confirm(`Delete ${u.name} (${u.email})? This cannot be undone.`)) return;
    setBusy(true);
    setNotice(null);
    try {
      await api.deleteUser(u._id);
      setNotice({ ok: true, text: `Deleted ${u.name}.` });
      if (editing?._id === u._id) stopEdit();
      // Step back a page if that was the last row on it.
      if (users.length === 1 && page > 1) setPage(page - 1);
      else setVersion((v) => v + 1);
    } catch (e) {
      setNotice({ ok: false, text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  const editingSelf = editing?._id === me?.id;

  return (
    <>
      <h1>Users</h1>

      <form className="toolbar" onSubmit={submitSearch} role="search">
        <input
          type="search"
          placeholder="Search by name or email"
          aria-label="Search users"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn">
          Search
        </button>
        {keyword && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setSearch('');
              setKeyword('');
              setPage(1);
            }}
          >
            Clear
          </button>
        )}
      </form>

      {notice && (
        <p className={`alert ${notice.ok ? 'ok' : 'error'}`} role={notice.ok ? 'status' : 'alert'}>
          {notice.text}
        </p>
      )}

      {editing && draft && (
        <form className="review-form" onSubmit={save}>
          <h2>Edit {editing.name}</h2>
          <div className="field stack">
            <label htmlFor="u-name">Name</label>
            <input
              id="u-name"
              value={draft.name}
              minLength={3}
              maxLength={30}
              required
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </div>
          <div className="field stack">
            <label htmlFor="u-email">Email</label>
            <input
              id="u-email"
              type="email"
              value={draft.email}
              required
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="u-role">Role</label>
            <select
              id="u-role"
              value={draft.role}
              disabled={editingSelf}
              onChange={(e) => setDraft({ ...draft, role: e.target.value as Draft['role'] })}
            >
              <option value="user">user</option>
              <option value="admin">admin</option>
            </select>
            <label htmlFor="u-active">Status</label>
            <select
              id="u-active"
              value={draft.active}
              disabled={editingSelf}
              onChange={(e) => setDraft({ ...draft, active: e.target.value as Draft['active'] })}
            >
              <option value="active">active</option>
              <option value="inactive">inactive</option>
            </select>
          </div>
          {editingSelf && (
            <p className="muted small">You can't change your own role or status.</p>
          )}
          <div className="field stack">
            <label htmlFor="u-pass">New password (leave empty to keep)</label>
            <input
              id="u-pass"
              type="password"
              autoComplete="new-password"
              minLength={3}
              maxLength={20}
              value={draft.password}
              onChange={(e) => setDraft({ ...draft, password: e.target.value })}
            />
          </div>
          <div className="actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save changes'}
            </button>
            <button type="button" className="btn" disabled={busy} onClick={stopEdit}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {status === 'loading' && (
        <p className="muted" role="status">
          Loading users…
        </p>
      )}
      {status === 'error' && (
        <p className="alert error" role="alert">
          {loadError}
        </p>
      )}
      {status === 'ready' && users.length === 0 && (
        <p className="muted">{keyword ? 'No users match your search.' : 'No users yet.'}</p>
      )}

      {status === 'ready' && users.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    {u.name}
                    {u._id === me?.id && <span className="tag you">You</span>}
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`tag role-${u.Role}`}>{u.Role}</span>
                  </td>
                  <td className={u.active === 'active' ? '' : 'muted'}>{u.active}</td>
                  <td className="muted small">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="row-actions">
                    <button
                      type="button"
                      className="link-btn"
                      disabled={busy}
                      onClick={() => startEdit(u)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="link-btn danger"
                      disabled={busy || u._id === me?.id}
                      title={u._id === me?.id ? "You can't delete your own account" : undefined}
                      onClick={() => remove(u)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="pager">
          <button
            type="button"
            className="btn"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            ← Previous
          </button>
          <span className="muted">
            Page {page} of {pages} · {total} users
          </span>
          <button
            type="button"
            className="btn"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Next →
          </button>
        </div>
      )}
    </>
  );
}
