export type ModeKey =
  | "FM"
  | "SSB"
  | "CW"
  | "AM"
  | "DMR"
  | "DSTAR"
  | "C4FM"
  | "OTHER";
export type PlaceType = "REPEATER" | "PARROT" | "SDR" | "STATION";

export interface Place {
  id: number;
  type: PlaceType;
  name: string;
  callsign: string | null;
  lat: number;
  lon: number;
  freqMhz: number | null;
  shiftMhz: number | null;
  mode: ModeKey;
  band: string;
  tone: string | null;
  note: string | null;
  status: "PENDING" | "VERIFIED" | "DISPUTED";
}

export interface ActiveCheckin {
  id: number;
  lat: number;
  lon: number;
  freqMhz: number;
  mode: ModeKey;
  band: string;
  locationName: string | null;
  note: string | null;
  startedAt: string;
  expiresAt: string;
  endedAt?: string | null;
  user: { callsign: string | null; username: string };
}

export interface MyCheckin extends Omit<ActiveCheckin, "user"> {
  endedAt: string | null;
}

export interface User {
  id: number;
  callsign: string | null;
  username: string;
  role: string;
  bio: string | null;
}

export interface Equipment {
  id: number;
  kind: "RADIO" | "ANTENNA" | "OTHER";
  name: string;
}

export interface MapMarker {
  id: string;
  lat: number;
  lon: number;
  color: string;
  label?: string;
}

export const TYPE_META: Record<string, { label: string; color: string }> = {
  USER: { label: "Active radio", color: "oklch(0.76 0.1 43)" },
  REPEATER: { label: "Repeater", color: "oklch(0.76 0.1 223)" },
  PARROT: { label: "Parrot", color: "oklch(0.7 0.05 260)" },
  SDR: { label: "SDR-receiver", color: "oklch(0.7 0.05 160)" },
  STATION: { label: "Station", color: "oklch(0.7 0.05 30)" },
};

export const MODES: { value: ModeKey; label: string }[] = [
  { value: "FM", label: "FM" },
  { value: "SSB", label: "SSB" },
  { value: "CW", label: "CW" },
  { value: "AM", label: "AM" },
  { value: "DMR", label: "DMR" },
  { value: "DSTAR", label: "D-STAR" },
  { value: "C4FM", label: "C4FM" },
  { value: "OTHER", label: "Other" },
];

export const BANDS = ["HF", "2m", "70cm", "PMR", "Other"];

export const modeLabel = (m: string) =>
  MODES.find((x) => x.value === m)?.label ?? m;
export const fmtFreq = (f: number | null) =>
  f == null ? "—" : f.toFixed(4).replace(/0$/, "") + " MHz";
export const fmtTime = (s: string) =>
  new Date(s).toLocaleString("hu-HU", {
    dateStyle: "short",
    timeStyle: "short",
  });
