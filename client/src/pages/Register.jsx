import React, { useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/roles';

const Register = () => {
  const { register } = useAuth();
  const history = useHistory();
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    defaultRole: 'picker',
    phone: '',
    truckLabel: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form);
      history.push('/join');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-12">
        <Link to="/" className="font-display text-3xl text-olive-deep">
          AgriRoute
        </Link>
        <h2 className="mt-8 text-2xl font-semibold tracking-tight">Create account</h2>
        <p className="mt-2 text-dust">Pick your usual role. You can override it per harvest day.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <label className="block">
            <span className="text-sm font-medium">Display name</span>
            <input
              required
              value={form.displayName}
              onChange={set('displayName')}
              className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={set('email')}
              className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={set('password')}
              className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Default role</span>
            <select
              value={form.defaultRole}
              onChange={set('defaultRole')}
              className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium">Phone (for tap-to-call)</span>
            <input
              type="tel"
              value={form.phone}
              onChange={set('phone')}
              placeholder="+63…"
              className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
            />
          </label>
          {form.defaultRole === 'truck' && (
            <label className="block">
              <span className="text-sm font-medium">Truck label</span>
              <input
                value={form.truckLabel}
                onChange={set('truckLabel')}
                placeholder="Red Isuzu"
                className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
              />
            </label>
          )}
          {error && <p className="text-sm text-alert">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="fd-cta w-full bg-mustard py-4 text-base font-semibold text-ink disabled:opacity-60"
          >
            {busy ? 'Creating…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-sm text-dust">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-sap underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
