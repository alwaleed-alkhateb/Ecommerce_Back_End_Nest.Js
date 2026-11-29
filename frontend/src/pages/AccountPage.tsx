import { useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api/client';
import type { AdminUser } from '../api/types';

type Notice = { ok: boolean; text: string } | null;

export default function AccountPage() {
  const [profile, setProfile] = useState<AdminUser | null>(null);
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameNotice, setNameNotice] = useState<Notice>(null);

  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [activating, setActivating] = useState(false);
  const [activationNotice, setActivationNotice] = useState<Notice>(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .me(controller.signal)
      .then((me) => {
        setProfile(me);
        setName(me.name);
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setLoadError(errorMessage(e));
      });
    return () => controller.abort();
  }, []);

  if (loadError) {
    return (
      <p className="alert error" role="alert">
        {loadError}
      </p>
    );
  }
  if (!profile) {
    return (
      <p className="muted" role="status">
        Loading…
      </p>
    );
  }

  const isActive = profile.active === 'active';

  async function saveName(event: FormEvent) {
    event.preventDefault();
    const next = name.trim();
    if (!profile || next === profile.name) return;
    setSavingName(true);
    setNameNotice(null);
    try {
      const updated = await api.updateMe(next);
      setProfile({ ...profile, name: updated.name });
      setName(updated.name);
      setNameNotice({ ok: true, text: 'Name updated.' });
    } catch (e) {
      setNameNotice({ ok: false, text: errorMessage(e) });
    } finally {
      setSavingName(false);
    }
  }

  async function sendCode() {
    setActivating(true);
    setActivationNotice(null);
    try {
      await api.sendActivationCode();
      setCodeSent(true);
      setCode('');
      setActivationNotice({
        ok: true,
        text: `We emailed a 6-digit code to ${profile?.email}. It expires in 10 minutes.`,
      });
    } catch (e) {
      setActivationNotice({ ok: false, text: errorMessage(e) });
    } finally {
      setActivating(false);
    }
  }

  async function activate(event: FormEvent) {
    event.preventDefault();
    setActivating(true);
    setActivationNotice(null);
    try {
      await api.activateAccount(code.trim());
      setProfile((p) => (p ? { ...p, active: 'active' } : p));
      setCodeSent(false);
      setActivationNotice({ ok: true, text: 'Your account is now active.' });
    } catch (e) {
      setActivationNotice({ ok: false, text: errorMessage(e) });
    } finally {
      setActivating(false);
    }
  }

  return (
    <div className="auth-form account">
      <h1>My account</h1>
      <p className="muted">
        {profile.email}{' '}
        <span className={`tag ${isActive ? '' : 'role-user'}`}>{profile.active}</span>
      </p>

      <h2>Profile</h2>
      <form onSubmit={saveName}>
        <div className="field stack">
          <label htmlFor="acc-name">Name</label>
          <input
            id="acc-name"
            value={name}
            minLength={3}
            maxLength={30}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        {nameNotice && (
          <p
            className={`alert ${nameNotice.ok ? 'ok' : 'error'}`}
            role={nameNotice.ok ? 'status' : 'alert'}
          >
            {nameNotice.text}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={savingName || name.trim() === profile.name}
        >
          {savingName ? 'Saving…' : 'Save name'}
        </button>
      </form>

      <h2 className="section-gap">Account status</h2>
      {isActive ? (
        <p className="alert ok" role="status">
          {activationNotice?.text ?? 'Your account is active.'}
        </p>
      ) : (
        <>
          <p className="muted">
            Your account is not active yet. We'll email a verification code to confirm it's you.
          </p>
          {activationNotice && (
            <p
              className={`alert ${activationNotice.ok ? 'ok' : 'error'}`}
              role={activationNotice.ok ? 'status' : 'alert'}
            >
              {activationNotice.text}
            </p>
          )}
          {codeSent ? (
            <form onSubmit={activate}>
              <div className="field stack">
                <label htmlFor="acc-code">Verification code</label>
                <input
                  id="acc-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                />
              </div>
              <div className="actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={activating || code.length !== 6}
                >
                  {activating ? 'Checking…' : 'Activate account'}
                </button>
                <button type="button" className="link-btn" disabled={activating} onClick={sendCode}>
                  Resend code
                </button>
              </div>
            </form>
          ) : (
            <button type="button" className="btn btn-primary" disabled={activating} onClick={sendCode}>
              {activating ? 'Sending…' : 'Email me a code'}
            </button>
          )}
        </>
      )}
    </div>
  );
}
