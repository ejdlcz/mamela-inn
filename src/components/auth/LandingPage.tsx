import { AlertTriangle, Eye, EyeOff, Loader2, Moon, Sun } from 'lucide-react';
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import logo from '../../assets/logo.png';
import type { Theme } from '../../types';

interface LandingPageProps {
  innName: string;
  theme: Theme;
  onToggleTheme: () => void;
  onLogin: (username: string, password: string) => Promise<boolean>;
}

export default function LandingPage(props: LandingPageProps) {
  const { innName, theme, onToggleTheme, onLogin } = props;
  const passwordRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (!(await onLogin(username, password))) setError('Incorrect username or password.');
    } catch {
      setError("Couldn't sign in. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  const checkCaps = (e: KeyboardEvent) => setCapsLock(e.getModifierState('CapsLock'));

  return (
    <div className="relative flex min-h-dvh flex-col bg-base px-5 py-6 text-ink">
      <button
        onClick={onToggleTheme}
        aria-label="Toggle day / night mode"
        className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-line"
      >
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <main className="m-auto w-full max-w-sm animate-rise">
        <img
          src={logo}
          alt={`${innName} logo`}
          className="mx-auto w-44 select-none"
          draggable={false}
        />
        <h1 className="text-center font-display text-4xl font-bold text-brand">{innName}</h1>

        <form
          onSubmit={submit}
          noValidate
          className="mt-6 space-y-4 rounded-2xl border-2 border-line bg-surface p-6"
        >
          <h2 className="font-display text-xl font-semibold">Sign in</h2>

          <label className="block text-sm font-semibold">
            Username
            <input
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || !username.trim()) return;
                e.preventDefault();
                passwordRef.current?.focus();
              }}
              enterKeyHint="next"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              className="field mt-1 font-normal"
            />
          </label>

          <div>
            <label htmlFor="password" className="block text-sm font-semibold">
              Password
            </label>
            <div className="relative mt-1">
              <input
                id="password"
                ref={passwordRef}
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyUp={checkCaps}
                onKeyDown={checkCaps}
                autoComplete="current-password"
                className="field pr-11"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? 'Hide password' : 'Show password'}
                aria-pressed={show}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {capsLock && <p className="mt-1 text-xs text-muted">Caps Lock is on.</p>}
          </div>

          {error && (
            <p role="alert" className="flex items-center gap-1.5 text-sm text-overdue-bright">
              <AlertTriangle size={14} />
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5">
            {busy && <Loader2 size={16} className="animate-spin" />}
            {busy ? 'Signing in' : 'Sign in'}
          </button>
          <p className="text-center text-xs text-muted">
            Forgot your password? Ask the owner to reset it.
          </p>
        </form>
      </main>
    </div>
  );
}
