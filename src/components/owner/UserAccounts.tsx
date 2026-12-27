import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabaseClient';

interface Account {
  id: string;
  username: string;
  role: 'owner' | 'staff';
}

/** Owner-only page at /UserAccounts. The server function re-checks the role. */
export default function UserAccounts({ onBack }: { onBack: () => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState('');
  const [role, setRole] = useState<Account['role']>('staff');
  const [myId, setMyId] = useState('');

  useEffect(() => {
    void supabase?.auth.getSession().then(({ data }) => setMyId(data.session?.user.id ?? ''));
  }, []);

  const call = useCallback(async (body: Record<string, string>) => {
    if (!supabase) {
      setMessage('Connect Supabase to manage accounts.');
      return false;
    }
    const { data, error } = await supabase.functions.invoke('manage-users', { body });
    if (error) {
      const detail = await (error as { context?: Response }).context?.json?.().catch(() => null);
      setMessage(detail?.error ?? error.message);
      return false;
    }
    setAccounts(data.accounts);
    return true;
  }, []);

  useEffect(() => {
    void call({ action: 'list' });
  }, [call]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (role === 'owner' && !window.confirm(`Give ${username} full owner access?`)) return;
    if (await call({ action: 'create', username, password, role })) {
      setMessage(`Added ${username} as ${role}.`);
      setRole('staff');
      setUsername('');
      setPassword('');
    }
  };

  const reset = async (a: Account) => {
    if (password.length < 8) return setMessage('Type a new password (8+ characters) below first.');
    if (!window.confirm(`Set the typed password for ${a.username}?`)) return;
    if (await call({ action: 'reset', id: a.id, password })) {
      setMessage(`Password changed for ${a.username}.`);
      setPassword('');
    }
  };

  return (
    <div className="mx-auto w-full max-w-xl space-y-5">
      <button onClick={onBack} className="btn-outline">Back</button>
      <h2 className="font-display text-2xl font-semibold">User accounts</h2>
      {message && <p role="status" className="text-sm">{message}</p>}

      <ul className="card divide-y divide-line">
        {accounts.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
            <span>
              <strong>{a.username}</strong> <span className="text-sm text-muted">{a.role}</span>
            </span>
            <span className="flex gap-2">
              <button className="btn-outline" onClick={() => void reset(a)}>Reset password</button>
              {a.id !== myId && (
                <button
                  className="btn-outline"
                  onClick={async () => {
                    if (window.confirm(`Delete ${a.username}?`) && (await call({ action: 'delete', id: a.id })))
                      setMessage(`Deleted ${a.username}.`);
                  }}
                >
                  Delete
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="card space-y-3 p-4">
        <h3 className="font-semibold">Add an account or reset a password</h3>
        <input className="field" placeholder="Username (new accounts)" aria-label="New username" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
        <input className="field" placeholder="Password, 8 or more characters" aria-label="New password" autoComplete="new-password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} />
        <label className="block text-sm font-semibold">
          Account type
          <select className="field mt-1 bg-surface" value={role} onChange={(e) => setRole(e.target.value as Account['role'])}>
            <option value="staff">Staff: front desk only</option>
            <option value="owner">Owner: full access</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password
        </label>
        <button className="btn-primary" type="submit">Add account</button>
      </form>
    </div>
  );
}
