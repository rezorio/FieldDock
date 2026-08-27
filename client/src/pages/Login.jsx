import React, { useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const history = useHistory();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      const redirectTo = location.state?.from?.pathname || '/join';
      history.push(redirectTo);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-12">
        <Link to="/" className="font-display text-3xl text-olive-deep">
          FieldDock
        </Link>
        <h2 className="mt-8 text-2xl font-semibold tracking-tight">Log in</h2>
        <p className="mt-2 text-dust">Back to the harvest day.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 text-base outline-none focus:border-sap"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 text-base outline-none focus:border-sap"
            />
          </label>
          {error && <p className="text-sm text-alert">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="fd-cta w-full bg-mustard py-4 text-base font-semibold text-ink disabled:opacity-60"
          >
            {busy ? 'Signing in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-sm text-dust">
          New here?{' '}
          <Link to="/register" className="font-medium text-sap underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
