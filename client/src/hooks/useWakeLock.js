import { useEffect, useRef } from 'react';

/** Keep the screen awake while on the harvest map (where supported). */
export const useWakeLock = (enabled) => {
  const lockRef = useRef(null);

  useEffect(() => {
    if (!enabled || typeof navigator === 'undefined' || !navigator.wakeLock) return undefined;

    let cancelled = false;

    const request = async () => {
      try {
        lockRef.current = await navigator.wakeLock.request('screen');
      } catch {
        /* unsupported or denied */
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !cancelled) request();
    };

    request();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (lockRef.current) {
        lockRef.current.release().catch(() => {});
        lockRef.current = null;
      }
    };
  }, [enabled]);
};
