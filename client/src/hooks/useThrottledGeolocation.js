import { useEffect, useRef } from 'react';

const haversineMeters = (a, b) => {
  if (!a || !b) return Infinity;
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/**
 * Battery-aware GPS: emit ~every 8–10s when moving, slower when nearly still.
 */
export const useThrottledGeolocation = (enabled, onUpdate) => {
  const lastSent = useRef(null);
  const lastCoords = useRef(null);
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    if (!enabled || !navigator.geolocation) return undefined;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const now = Date.now();
        const moved = haversineMeters(lastCoords.current, coords);
        const elapsed = lastSent.current ? now - lastSent.current : Infinity;
        const interval = moved > 8 ? 8000 : 20000;

        if (elapsed >= interval) {
          lastSent.current = now;
          lastCoords.current = coords;
          onUpdateRef.current(coords);
        }
      },
      () => {
        /* permission denied handled by caller alerts if needed */
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        lastSent.current = Date.now();
        lastCoords.current = coords;
        onUpdateRef.current(coords);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [enabled]);
};
