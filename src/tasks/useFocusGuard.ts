import { useEffect, useRef } from "react";

/**
 * While `active`, records whether the user left the page (tab switch, window blur).
 * A run where that happened has unreliable reaction times, so callers discard it.
 */
export function useFocusGuard(active: boolean) {
  const lost = useRef(false);
  useEffect(() => {
    if (!active) return;
    lost.current = false;
    const onHide = () => { if (document.hidden) lost.current = true; };
    const onBlur = () => { lost.current = true; };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", onBlur);
    };
  }, [active]);
  return lost;
}
