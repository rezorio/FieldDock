import React, { useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { createHarvestDay, getHarvestDay } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/roles';

const JoinHarvest = () => {
  const { user, logout } = useAuth();
  const history = useHistory();
  const [mode, setMode] = useState('join');
  const [name, setName] = useState('');
  const [cropLabel, setCropLabel] = useState('');
  const [code, setCode] = useState('');
  const [role, setRole] = useState(user?.defaultRole || 'picker');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const goToHarvest = (harvestCode, sessionRole) => {
    sessionStorage.setItem(`fielddock_role_${harvestCode}`, sessionRole);
    history.push(`/harvest/${encodeURIComponent(harvestCode)}`);
  };

  const onCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const day = await createHarvestDay({ name, cropLabel });
      goToHarvest(day.code, role);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create harvest day');
    } finally {
      setBusy(false);
    }
  };

  const onJoin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const cleaned = code.trim().toUpperCase();
      await getHarvestDay(cleaned);
      goToHarvest(cleaned, role);
    } catch (err) {
      setError(err.response?.data?.message || 'Harvest day not found');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
        <Link to="/" className="font-display text-2xl text-olive-deep">
          FieldDock
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-dust">{user?.displayName}</span>
          <button type="button" onClick={logout} className="font-medium text-sap underline">
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-6 py-10">
        <h1 className="text-2xl font-semibold">Harvest day</h1>
        <p className="mt-2 text-dust">Create a yellable code or join one shouted across the row.</p>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={() => setMode('join')}
            className={`flex-1 py-3 text-sm font-semibold ${
              mode === 'join' ? 'bg-olive-deep text-paper' : 'bg-white text-ink border border-ink/15'
            }`}
          >
            Join with code
          </button>
          <button
            type="button"
            onClick={() => setMode('create')}
            className={`flex-1 py-3 text-sm font-semibold ${
              mode === 'create' ? 'bg-olive-deep text-paper' : 'bg-white text-ink border border-ink/15'
            }`}
          >
            Create day
          </button>
        </div>

        <label className="mt-8 block">
          <span className="text-sm font-medium">Your role today</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>

        {mode === 'create' ? (
          <form onSubmit={onCreate} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-medium">Day name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Block B morning"
                className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium">Crop / block label</span>
              <input
                value={cropLabel}
                onChange={(e) => setCropLabel(e.target.value)}
                placeholder="Mango"
                className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 outline-none focus:border-sap"
              />
            </label>
            {error && <p className="text-sm text-alert">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="fd-cta w-full bg-mustard py-4 font-semibold text-ink disabled:opacity-60"
            >
              {busy ? 'Creating…' : 'Create & enter'}
            </button>
          </form>
        ) : (
          <form onSubmit={onJoin} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-medium">Yellable code</span>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="MANGO-7K2"
                className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 font-mono text-lg tracking-wider outline-none focus:border-sap"
              />
            </label>
            {error && <p className="text-sm text-alert">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="fd-cta w-full bg-mustard py-4 font-semibold text-ink disabled:opacity-60"
            >
              {busy ? 'Joining…' : 'Enter harvest'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
};

export default JoinHarvest;
