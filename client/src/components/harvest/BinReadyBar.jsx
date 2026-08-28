import React, { useEffect, useState } from 'react';
import { formatWait, roleLabel } from '../../utils/roles';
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
  const [justFinished, setJustFinished] = useState(false);

  useEffect(() => {
    setWaitMin(formatWait(state?.binReadyAt));
    if (!state?.binReadyAt) return undefined;
    const id = setInterval(() => setWaitMin(formatWait(state.binReadyAt)), 15000);
    return () => clearInterval(id);
  }, [state?.binReadyAt]);

  useEffect(() => {
    if (!justFinished) return undefined;
    const t = setTimeout(() => setJustFinished(false), 4000);
    return () => clearTimeout(t);
  }, [justFinished]);

  const canSetGate = role === 'farm_lead' || role === 'loader';
  const canBinReady = role === 'farm_lead' || role === 'picker' || role === 'loader';
  const isTruck = role === 'truck';
  const gateSet = !!state?.gate;
  const binsReady = !!state?.binReadyAt;
  const truckHere = !!state?.truckArrivedAt;
  const canFinishLoad =
    truckHere && (canSetGate || isTruck);

  const displayStatus =
    binsReady && truckEta != null && !truckHere
      ? `3/4 · Truck en route · ETA ${truckEta} min`
      : statusText || state?.statusText || '…';

  const finishLoad = async () => {
    await onClearBinReady();
    setJustFinished(true);
  };

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-4"
      style={{ zIndex: 2000 }}
    >
      <div className="pointer-events-auto mx-auto max-h-[50vh] max-w-xl overflow-y-auto space-y-3 border border-paper/20 bg-olive-deep p-4 text-paper shadow-lg">
        {justFinished && (
          <div className="fd-status-in border border-mustard/50 bg-mustard/20 px-3 py-3 text-sm font-semibold text-mustard">
            Load finished. Gate stays. When bins are full again, tap Bin Ready.
          </div>
        )}

        <div className="flex items-start justify-between gap-2">
          <p key={displayStatus} className="fd-status-in text-base font-medium leading-snug">
            {displayStatus}
            {state?.loadHint && binsReady && !truckHere ? (
              <span className="ml-2 font-mono text-xs uppercase tracking-wider text-mustard">
                {state.loadHint} load
              </span>
            ) : null}
            {binsReady && waitMin != null && !truckHere ? (
              <span className="ml-2 font-mono text-xs text-paper/70">{waitMin}m waited</span>
            ) : null}
          </p>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-paper/60">
            {roleLabel(role)}
          </span>
        </div>

        {gateSet && (
          <p className="text-xs text-paper/70">
            Gate: <span className="text-paper">{state.gate.label || 'Pinned'}</span>
          </p>
        )}

        {/* Phase: set / move gate (hide while truck is loading) */}
        {!truckHere && ( !gateSet || canSetGate) && (
          <GateControls
            canSetGate={canSetGate}
            role={role}
            myLocation={myLocation}
            onSetGate={onSetGate}
            busy={busy}
            gateSet={gateSet}
          />
        )}

        {/* Phase: call the truck */}
        {canBinReady && gateSet && !binsReady && !justFinished && (
          <div className="space-y-2 border-t border-paper/20 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-mustard">
              Call the truck
            </p>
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

        {/* Phase: truck arriving */}
        {isTruck && binsReady && !truckHere && (
          <div className="space-y-2 border-t border-paper/20 pt-3">
            <p className="text-sm text-paper/80">Drive to the GATE flag. When you stop there:</p>
            <button
              type="button"
              disabled={busy}
              onClick={onTruckArrived}
              className="fd-cta w-full bg-canal py-4 text-base font-bold text-paper disabled:opacity-60"
            >
              I&apos;m at the gate
            </button>
          </div>
        )}

        {binsReady && !truckHere && !isTruck && (
          <p className="border-t border-paper/20 pt-3 text-sm text-paper/75">
            Waiting for the truck to arrive and tap &quot;I&apos;m at the gate&quot;.
          </p>
        )}

        {/* Phase: END of run — truck is here */}
        {truckHere && (
          <div className="space-y-3 border-t border-mustard/40 pt-3">
            <div className="bg-mustard px-3 py-3 text-ink">
              <p className="text-sm font-bold uppercase tracking-wide">Truck is here</p>
              <p className="mt-1 text-sm">
                Load the fruit onto the truck now.
                {state.truckArrivedBy?.displayName
                  ? ` (${state.truckArrivedBy.displayName})`
                  : ''}
              </p>
            </div>
            {canFinishLoad ? (
              <button
                type="button"
                disabled={busy}
                onClick={finishLoad}
                className="fd-cta w-full bg-paper py-4 text-base font-bold text-ink disabled:opacity-60"
              >
                Load finished — next round
              </button>
            ) : (
              <p className="text-sm text-paper/75">
                Farm lead, loader, or truck taps <strong>Load finished</strong> when the fruit is
                on the truck.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BinReadyBar;
