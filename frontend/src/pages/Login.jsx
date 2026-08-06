import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { token, user } = await api.login(email, password);
      login(token, user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-body">
      <div className="auth-shell">
        <h1>Welcome back</h1>
        <p className="sub">Log in to view or manage your reservations.</p>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleSubmit} className="card">
          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="sub" style={{ marginTop: 16 }}>
          No account? <Link to="/register" style={{ color: 'var(--pine-deep)', fontWeight: 600 }}>Sign up</Link>
        </p>
        <p className="sub mono" style={{ fontSize: 12 }}>
          Demo: admin@concierge.dev / AdminPass123 · guest@concierge.dev / GuestPass123
        </p>
      </div>
    </div>
  );
}
