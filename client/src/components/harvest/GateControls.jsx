import React, { useState } from 'react';

const GateControls = ({ canSetGate, myLocation, onSetGate, busy }) => {
  const [label, setLabel] = useState('');

  if (!canSetGate) return null;

  const useMyLocation = () => {
    if (!myLocation) {
      alert('Waiting for your GPS…');
      return;
    }
    onSetGate({ lat: myLocation.lat, lng: myLocation.lng, label });
  };

  return (
    <div className="space-y-2">
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Gate label (North dirt road)"
        className="w-full border border-ink/20 bg-white px-3 py-3 text-sm outline-none focus:border-sap"
      />
      <button
        type="button"
        disabled={busy}
        onClick={useMyLocation}
        className="fd-cta w-full border border-ink/30 bg-paper py-3.5 text-sm font-semibold text-ink disabled:opacity-60"
      >
        Use my location as gate
      </button>
    </div>
  );
};

export default GateControls;
