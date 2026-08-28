import React, { useState } from 'react';
import { roleLabel } from '../../utils/roles';

const GateControls = ({ canSetGate, role, myLocation, onSetGate, busy, gateSet }) => {
  const [label, setLabel] = useState('');

  if (!canSetGate) {
    return (
      <p className="rounded border border-paper/25 bg-ink/30 px-3 py-3 text-sm text-paper/90">
        Gate can only be set by <strong>Farm lead</strong> or <strong>Loader</strong>.
        You joined as <strong>{roleLabel(role)}</strong>. Exit and rejoin with that role.
      </p>
    );
  }

  const useMyLocation = () => {
    if (!myLocation) {
      alert('Waiting for your GPS… Allow location, then try again.');
      return;
    }
    onSetGate({ lat: myLocation.lat, lng: myLocation.lng, label });
  };

  return (
    <div className="space-y-2 border-t border-paper/20 pt-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-mustard">
        {gateSet ? 'Move loading gate' : 'Set loading gate'}
      </p>
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Gate label (North dirt road)"
        className="w-full border border-paper/30 bg-white px-3 py-3 text-sm text-ink outline-none"
      />
      <button
        type="button"
        disabled={busy || !myLocation}
        onClick={useMyLocation}
        className="fd-cta w-full bg-mustard py-4 text-base font-bold text-ink disabled:opacity-50"
      >
        {!myLocation ? 'Waiting for GPS…' : gateSet ? 'Update gate to my spot' : 'Plant gate at my spot'}
      </button>
    </div>
  );
};

export default GateControls;
