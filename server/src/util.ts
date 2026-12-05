import { EventEmitter } from "node:events";

export const MODES = [
  "FM",
  "SSB",
  "CW",
  "AM",
  "DMR",
  "DSTAR",
  "C4FM",
  "OTHER",
] as const;

// Real-time notification: When the map content changes, the SSE connections notify the clients.
export const bus = new EventEmitter();
bus.setMaxListeners(0);

export function bandOf(mhz: number): string {
  if (mhz > 0 && mhz < 30) return "HF";
  if (mhz >= 144 && mhz <= 146) return "2m";
  if (mhz >= 430 && mhz <= 440) return "70cm";
  if (mhz >= 446 && mhz <= 446.2) return "PMR";
  return "Other";
}

export function num(
  d: { toString(): string } | null | undefined,
): number | null {
  return d == null ? null : Number(d.toString());
}

export function parseBbox(s?: string) {
  if (!s) return null;
  const p = s.split(",").map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return null;
  return { minLon: p[0], minLat: p[1], maxLon: p[2], maxLat: p[3] };
}

// Privacy: We round the check-in location to within ~100 m.
export const fuzz = (n: number) => Math.round(n * 1000) / 1000;
