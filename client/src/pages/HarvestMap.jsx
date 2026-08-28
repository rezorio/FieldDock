import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchRoute } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { useThrottledGeolocation } from '../hooks/useThrottledGeolocation';
import { useWakeLock } from '../hooks/useWakeLock';
import BinReadyBar from '../components/harvest/BinReadyBar';
import ConnectionBanner from '../components/harvest/ConnectionBanner';
import MemberSidebar from '../components/harvest/MemberSidebar';
import HarvestMapView from '../components/map/HarvestMapView';
import {
  emitBinReady,
  emitClearBinReady,
  emitLocationUpdate,
  emitSetLoadingGate,
  emitTruckArrived,
  getSocket,
  joinHarvest,
} from '../socket';
import { roleLabel } from '../utils/roles';

const playBinReadyAlert = () => {
  try {
    if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 660;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, 180);
  } catch {
    /* ignore */
  }
};

const HarvestMap = () => {
  const { code: rawCode } = useParams();
  const code = decodeURIComponent(rawCode || '').toUpperCase();
  const { user } = useAuth();
  const role =
    sessionStorage.getItem(`agriroute_role_${code}`) || user?.defaultRole || 'picker';

  const [state, setState] = useState(null);
  const [connected, setConnected] = useState(false);
  const [joined, setJoined] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [myLocation, setMyLocation] = useState(null);
  const [route, setRoute] = useState(null);
  const [truckEta, setTruckEta] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 768);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [socketId, setSocketId] = useState(() => getSocket()?.id);
  const lastBinReadyAt = useRef(null);

  useWakeLock(joined);

  useEffect(() => {
    const onResize = () => {
      setWindowWidth(window.innerWidth);
      if (window.innerWidth >= 768) setIsSidebarOpen(true);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const socket = getSocket();
    if (!socket || !user) return undefined;

    const onConnect = () => {
      setConnected(true);
      setSocketId(socket.id);
    };
    const onDisconnect = () => setConnected(false);
    setSocketId(socket.id);
    const onState = (next) => {
      if (!cancelled) setState(next);
    };

    setConnected(socket.connected);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('harvest-state', onState);
    socket.on('bin-ready-alert', () => {
      if (role === 'truck') playBinReadyAlert();
    });

    const enter = async () => {
      const res = await joinHarvest(code, role);
      if (cancelled) return;
      if (!res?.ok) {
        setJoinError(res?.message || 'Could not join harvest day');
        return;
      }
      setJoined(true);
      setState(res.state);
      setJoinError('');
    };

    if (socket.connected) enter();
    else socket.once('connect', enter);

    return () => {
      cancelled = true;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('harvest-state', onState);
      socket.off('bin-ready-alert');
    };
  }, [code, role, user]);

  useEffect(() => {
    if (role === 'truck' && state?.binReadyAt && state.binReadyAt !== lastBinReadyAt.current) {
      lastBinReadyAt.current = state.binReadyAt;
      playBinReadyAlert();
    }
  }, [state?.binReadyAt, role]);

  const onGeo = useCallback((coords) => {
    setMyLocation(coords);
    emitLocationUpdate(coords);
  }, []);

  useThrottledGeolocation(joined, onGeo);

  useEffect(() => {
    const loadRoute = async () => {
      if (role !== 'truck' || !state?.gate || !myLocation || !state?.binReadyAt) {
        setRoute(null);
        setTruckEta(null);
        return;
      }
      try {
        const data = await fetchRoute(myLocation, {
          lat: state.gate.lat,
          lng: state.gate.lng,
        });
        setRoute(data);
        const summary = data?.features?.[0]?.properties?.summary;
        if (summary?.duration != null) {
          setTruckEta(Math.round(summary.duration / 60));
        } else {
          setTruckEta(null);
        }
      } catch {
        setRoute(null);
        setTruckEta(null);
      }
    };
    loadRoute();
  }, [role, state?.gate, state?.binReadyAt, myLocation?.lat, myLocation?.lng]);

  const members = state?.members || [];
  const shareUrl = useMemo(
    () => `${window.location.origin}/harvest/${encodeURIComponent(code)}`,
    [code]
  );

  const handleSetGate = async (payload) => {
    setBusy(true);
    const res = await emitSetLoadingGate(payload);
    setBusy(false);
    if (!res.ok) alert(res.message || 'Could not set gate');
    else if (res.state) setState(res.state);
  };

  const handleBinReady = async (loadHint) => {
    setBusy(true);
    const res = await emitBinReady({ loadHint });
    setBusy(false);
    if (!res.ok) alert(res.message || 'Could not mark bins ready');
    else if (res.state) setState(res.state);
  };

  const handleClear = async () => {
    setBusy(true);
    const res = await emitClearBinReady();
    setBusy(false);
    if (!res.ok) alert(res.message || 'Could not clear');
    else if (res.state) setState(res.state);
  };

  const handleArrived = async () => {
    setBusy(true);
    const res = await emitTruckArrived();
    setBusy(false);
    if (!res.ok) alert(res.message || 'Could not mark arrival');
    else if (res.state) setState(res.state);
  };

  if (joinError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-ink">
        <p className="text-lg font-semibold">{joinError}</p>
        <Link to="/join" className="mt-4 text-sap underline">
          Back to join
        </Link>
      </div>
    );
  }

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-olive-deep">
      <ConnectionBanner connected={connected} />

      <div className="z-30 flex items-center justify-between gap-3 bg-olive-deep px-3 py-2 text-paper sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          {windowWidth < 768 && (
            <button
              type="button"
              className="shrink-0 border border-paper/30 px-2 py-2 text-xs font-semibold uppercase tracking-wide"
              onClick={() => setIsSidebarOpen(true)}
            >
              Crew
            </button>
          )}
          <div className="min-w-0">
            <p className="truncate font-mono text-sm tracking-wider text-mustard">
              {code}
            </p>
            <p className="truncate text-xs text-paper/70">
              {state?.meta?.name}
              {state?.meta?.cropLabel ? ` · ${state.meta.cropLabel}` : ''}
              {` · ${roleLabel(role)}`}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="border border-paper/30 px-3 py-2 text-xs font-medium"
            onClick={() => {
              navigator.clipboard.writeText(shareUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            }}
          >
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <Link to="/join" className="text-xs text-paper/80 underline">
            Exit
          </Link>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1">
        <MemberSidebar
          members={members}
          myUserId={user?.userId}
          isOpen={isSidebarOpen}
          setIsOpen={setIsSidebarOpen}
          windowWidth={windowWidth}
        />
        <div className="relative min-h-0 flex-1">
          {joined ? (
            <HarvestMapView
              members={members}
              mySocketId={socketId}
              gate={state?.gate}
              route={route}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-paper">Joining…</div>
          )}
          <BinReadyBar
            state={state}
            role={role}
            myLocation={myLocation}
            statusText={state?.statusText}
            truckEta={truckEta}
            onSetGate={handleSetGate}
            onBinReady={handleBinReady}
            onClearBinReady={handleClear}
            onTruckArrived={handleArrived}
            busy={busy}
          />
        </div>
      </div>
    </div>
  );
};

export default HarvestMap;
