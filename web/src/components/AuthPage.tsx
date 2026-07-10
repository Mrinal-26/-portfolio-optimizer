import { useState } from 'react';
import type { FormEvent } from 'react';
import type { AuthSession } from '../lib/auth';
import { login, register } from '../lib/auth';

interface AuthPageProps {
  onAuthenticated: (session: AuthSession) => void;
}

type AuthMode = 'login' | 'register';

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('Alex Mercer');
  const [email, setEmail] = useState('alex@quantai.local');
  const [password, setPassword] = useState('QuantAI2026');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const session = isRegister
        ? await register(name, email, password)
        : await login(email, password);
      onAuthenticated(session);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Unable to authenticate.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="auth-brand">
          <div className="auth-logo">
            <span className="material-symbols-outlined">account_balance</span>
          </div>
          <div>
            <h1>QuantAI Pro</h1>
            <p>Secure portfolio workspace</p>
          </div>
        </div>

        <form className="auth-card" onSubmit={handleSubmit}>
          <div>
            <p className="section-label">{isRegister ? 'Create Account' : 'Welcome Back'}</p>
            <h2>{isRegister ? 'Start a protected session' : 'Sign in to continue'}</h2>
          </div>

          {isRegister && (
            <label>
              <span className="form-label">Full Name</span>
              <input
                className="form-input"
                value={name}
                onChange={event => setName(event.target.value)}
                autoComplete="name"
              />
            </label>
          )}

          <label>
            <span className="form-label">Email</span>
            <input
              className="form-input"
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              autoComplete="email"
            />
          </label>

          <label>
            <span className="form-label">Password</span>
            <input
              className="form-input"
              type="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </label>

          {error && (
            <div className="auth-error">
              <span className="material-symbols-outlined">error</span>
              {error}
            </div>
          )}

          <button className="btn btn-primary auth-submit" type="submit" disabled={isSubmitting}>
            <span className="material-symbols-outlined">{isRegister ? 'person_add' : 'login'}</span>
            {isSubmitting ? 'Authenticating...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>

          <button
            className="auth-mode-toggle"
            type="button"
            onClick={() => {
              setMode(isRegister ? 'login' : 'register');
              setError('');
            }}
          >
            {isRegister ? 'Already have an account? Sign in' : 'Need an account? Register'}
          </button>
        </form>
      </section>

      <aside className="auth-aside">
        <div>
          <p className="section-label">Database Ready</p>
          <h2>SQLite-backed access for your optimizer dashboard</h2>
        </div>
        <div className="auth-feature-grid">
          {[
            ['encrypted', 'PBKDF2 password hashes'],
            ['database', 'Local SQLite user store'],
            ['vpn_key', 'Bearer session tokens'],
          ].map(([icon, text]) => (
            <div className="auth-feature" key={text}>
              <span className="material-symbols-outlined">{icon}</span>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </aside>
    </main>
  );
}
