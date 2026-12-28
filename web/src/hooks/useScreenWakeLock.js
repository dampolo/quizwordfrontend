import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export default function useScreenWakeLock(enabled) {
  const { t } = useTranslation();
  const [active, setActive] = useState(false);
  const showWakeLockError = useEffectEvent((key) => {
    toast.error(t(key));
  });

  useEffect(() => {
    if (!enabled) return;

    if (!navigator.wakeLock?.request) {
      showWakeLockError("SCREEN_WAKE_LOCK.UNAVAILABLE");
      return;
    }

    let disposed = false;
    let wakeLock = null;
    let requesting = false;
    let notified = false;

    async function acquire() {
      if (disposed || requesting || wakeLock || document.visibilityState !== "visible") return;
      requesting = true;
      try {
        const lock = await navigator.wakeLock.request("screen");
        // A pending request can finish after playback stops or the page hides.
        if (disposed || document.visibilityState !== "visible") {
          await lock.release();
          return;
        }
        wakeLock = lock;
        setActive(true);
        lock.addEventListener("release", () => {
          if (wakeLock === lock) {
            wakeLock = null;
            if (!disposed) setActive(false);
          }
        }, { once: true });
      } catch {
        if (!disposed && !notified) {
          notified = true;
          showWakeLockError("SCREEN_WAKE_LOCK.ERROR");
        }
      } finally {
        requesting = false;
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") void acquire();
    }

    void acquire();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      disposed = true;
      setActive(false);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (wakeLock) void wakeLock.release().catch(() => {});
    };
  }, [enabled]);

  return enabled && active;
}
