export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

/** Demo/test mode: add ?quick=1 to the URL to shorten every trial. */
export const isQuick = () => typeof window !== "undefined" && /[?&]quick=1/.test(window.location.href);
