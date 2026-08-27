import React, { useEffect, useState } from 'react';
import { formatWait } from '../../utils/roles';
import GateControls from './GateControls';

const LOAD_HINTS = [
  { value: 'light', label: 'Light' },
  { value: 'half', label: 'Half' },
  { value: 'full', label: 'Full' },
];

const BinReadyBar = ({
  state,
  role,
  myLocation,
  statusText,
  truckEta,
  onSetGate,
  onBinReady,
  onClearBinReady,
  onTruckArrived,
  busy,
}) => {
  const [loadHint, setLoadHint] = useState('half');
  const [waitMin, setWaitMin] = useState(() => formatWait(state?.binReadyAt));

  useEffect(() => {
    setWaitMin(formatWait(state?.binReadyAt));
    if (!state?.binReadyAt) return undefined;
    const id = setInterval(() => setWaitMin(formatWait(state.binReadyAt)), 15000);
    return () => clearInterval(id);
  }, [state?.binReadyAt]);

  const canSetGate = role === 'farm_lead' || role === 'loader';
  const canBinReady = role === 'farm_lead' || role === 'picker' || role === 'loader';
  const canClear = canSetGate;
  const isTruck = role === 'truck';

  const displayStatus =
    state?.binReadyAt && truckEta != null && !state?.truckArrivedAt
      ? `Truck en route · ETA ${truckEta} min`
      : statusText || state?.statusText || '…';

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 sm:p-4">
      <div className="pointer-events-auto mx-auto max-w-xl space-y-3 bg-olive-deep/95 p-4 text-paper backdrop-blur-sm">
        <p key={displayStatus} className="fd-status-in text-base font-medium leading-snug">
          {displayStatus}
          {state?.loadHint ? (
            <span className="ml-2 font-mono text-xs uppercase tracking-wider text-mustard">
              {state.loadHint} load
            </span>
          ) : null}
          {state?.binReadyAt && waitMin != null && !state.truckArrivedAt ? (
            <span className="ml-2 font-mono text-xs text-paper/70">{waitMin}m waited</span>
          ) : null}
        </p>

        {state?.gate?.label && (
          <p className="text-xs text-paper/70">
            Gate: <span className="text-paper">{state.gate.label}</span>
          </p>
        )}

        <GateControls
          canSetGate={canSetGate}
          myLocation={myLocation}
          onSetGate={onSetGate}
          busy={busy}
        />

        {canBinReady && state?.gate && !state?.binReadyAt && (
          <div className="space-y-2">
            <div className="flex gap-2">
              {LOAD_HINTS.map((h) => (
                <button
                  key={h.value}
                  type="button"
                  onClick={() => setLoadHint(h.value)}
                  className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wide ${
                    loadHint === h.value
                      ? 'bg-mustard text-ink'
                      : 'border border-paper/30 text-paper'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onBinReady(loadHint)}
              className="fd-cta w-full bg-mustard py-4 text-base font-bold text-ink disabled:opacity-60"
            >
              Bin Ready
            </button>
          </div>
        )}

        {canClear && state?.binReadyAt && (
          <button
            type="button"
            disabled={busy}
            onClick={onClearBinReady}
            className="fd-cta w-full border border-paper/40 py-3 text-sm font-semibold text-paper disabled:opacity-60"
          >
            Clear bin ready (loaded)
          </button>
        )}

        {isTruck && state?.binReadyAt && !state?.truckArrivedAt && (
          <button
            type="button"
            disabled={busy}
            onClick={onTruckArrived}
            className="fd-cta w-full bg-canal py-4 text-base font-bold text-paper disabled:opacity-60"
          >
            I&apos;m at the gate
          </button>
        )}
      </div>
    </div>
  );
};

export default BinReadyBar;
