import "dotenv/config";
import { Mode, PlaceType, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { bandOf } from "../src/util";

const prisma = new PrismaClient();

// Kitalált demo adatok, NEM valós átjátszólista.
const places: {
  type: PlaceType;
  name: string;
  callsign?: string;
  lat: number;
  lon: number;
  f: number;
  shift?: number;
  mode: Mode;
  tone?: string;
  note?: string;
}[] = [
  {
    type: "REPEATER",
    name: "Budapest – Gellért-hegy",
    callsign: "HG0RBP",
    lat: 47.486,
    lon: 19.045,
    f: 145.6,
    shift: -0.6,
    mode: "FM",
    tone: "88.5 Hz CTCSS",
  },
  {
    type: "REPEATER",
    name: "Pécs – Misina",
    callsign: "HG0RPS",
    lat: 46.09,
    lon: 18.2,
    f: 145.7,
    shift: -0.6,
    mode: "FM",
    tone: "88.5 Hz CTCSS",
  },
  {
    type: "REPEATER",
    name: "Miskolc – Avas",
    callsign: "HG0RMK",
    lat: 48.09,
    lon: 20.8,
    f: 438.7,
    shift: -7.6,
    mode: "FM",
    tone: "88.5 Hz CTCSS",
  },
  {
    type: "REPEATER",
    name: "Szeged",
    callsign: "HG0RSZ",
    lat: 46.25,
    lon: 20.15,
    f: 145.625,
    shift: -0.6,
    mode: "FM",
    tone: "DCS 023",
  },
  {
    type: "REPEATER",
    name: "Debrecen",
    callsign: "HG0RDB",
    lat: 47.53,
    lon: 21.62,
    f: 145.7375,
    shift: -0.6,
    mode: "FM",
    tone: "88.5 Hz CTCSS",
  },
  {
    type: "REPEATER",
    name: "Sopron",
    callsign: "HG0RSP",
    lat: 47.68,
    lon: 16.58,
    f: 438.9,
    shift: -7.6,
    mode: "DMR",
    tone: "CC1",
  },
  {
    type: "PARROT",
    name: "Budapest PMR papagáj",
    lat: 47.45,
    lon: 19.1,
    f: 446.1,
    mode: "FM",
    tone: "nincs",
  },
  {
    type: "PARROT",
    name: "Pest megyei papagáj",
    lat: 47.6,
    lon: 19.3,
    f: 446.075,
    mode: "FM",
    tone: "67.0 Hz",
  },
  {
    type: "SDR",
    name: "KiwiSDR Budapest",
    callsign: "HA5SDR",
    lat: 47.5,
    lon: 19.1,
    f: 14.2,
    mode: "SSB",
    note: "0–30 MHz",
  },
  {
    type: "SDR",
    name: "WebSDR Szeged",
    callsign: "HA8WEB",
    lat: 46.26,
    lon: 20.14,
    f: 7.1,
    mode: "SSB",
    note: "HF",
  },
  {
    type: "STATION",
    name: "Egyetemi rádiós klub",
    callsign: "HA5KDQ",
    lat: 47.48,
    lon: 19.06,
    f: 145.5,
    mode: "FM",
    note: "Klubállomás",
  },
];

const users = [
  { callsign: "HA5DEMO", username: "Demo Dani", email: "demo@radiohub.local" },
  {
    callsign: "HA5KPB",
    username: "Kovács Péter",
    email: "peter@radiohub.local",
  },
  { callsign: "HA2NAN", username: "Nagy Anna", email: "anna@radiohub.local" },
  {
    callsign: "HA8SZG",
    username: "Szabó Gergő",
    email: "gergo@radiohub.local",
  },
];

async function main() {
  await prisma.report.deleteMany();
  await prisma.checkin.deleteMany();
  await prisma.place.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);
  const created = [];
  for (const u of users)
    created.push(await prisma.user.create({ data: { ...u, passwordHash } }));
  const [demo, peter, anna, gergo] = created;

  await prisma.user.update({
    where: { id: demo.id },
    data: { role: "ADMIN", bio: "Demo felhasználó" },
  });
  await prisma.equipment.createMany({
    data: [
      { userId: demo.id, kind: "RADIO", name: "Baofeng UV-K6" },
      { userId: demo.id, kind: "ANTENNA", name: "Diamond X50" },
    ],
  });

  for (const p of places) {
    await prisma.place.create({
      data: {
        type: p.type,
        name: p.name,
        callsign: p.callsign,
        lat: p.lat,
        lon: p.lon,
        freqMhz: p.f,
        shiftMhz: p.shift,
        mode: p.mode,
        tone: p.tone,
        note: p.note,
        band: bandOf(p.f),
        status: "VERIFIED",
      },
    });
  }

  const h = 3_600_000;
  const now = Date.now();
  const active = [
    {
      userId: peter.id,
      f: 145.5,
      mode: "FM" as Mode,
      lat: 47.5,
      lon: 19.04,
      loc: "Budapest",
      note: "Hívófrekvencián",
      hours: 3,
    },
    {
      userId: anna.id,
      f: 438.8,
      mode: "DMR" as Mode,
      lat: 47.68,
      lon: 17.63,
      loc: "Győr",
      note: "TG 216",
      hours: 4,
    },
    {
      userId: gergo.id,
      f: 7.13,
      mode: "CW" as Mode,
      lat: 47.53,
      lon: 21.63,
      loc: "Debrecen",
      note: "QRP, terepen",
      hours: 2,
    },
  ];
  for (const a of active) {
    await prisma.checkin.create({
      data: {
        userId: a.userId,
        freqMhz: a.f,
        mode: a.mode,
        band: bandOf(a.f),
        lat: a.lat,
        lon: a.lon,
        locationName: a.loc,
        note: a.note,
        startedAt: new Date(now - h / 2),
        expiresAt: new Date(now + a.hours * h),
      },
    });
  }

  // Régi bejelentkezések a demo felhasználónak (napló / statisztika)
  const past = [
    { f: 145.5, mode: "FM" as Mode, days: 2, min: 45 },
    { f: 438.8, mode: "DMR" as Mode, days: 5, min: 90 },
    { f: 14.25, mode: "SSB" as Mode, days: 9, min: 120 },
    { f: 446.1, mode: "FM" as Mode, days: 14, min: 20 },
  ];
  for (const p of past) {
    const start = now - p.days * 24 * h;
    await prisma.checkin.create({
      data: {
        userId: demo.id,
        freqMhz: p.f,
        mode: p.mode,
        band: bandOf(p.f),
        lat: 47.38,
        lon: 18.9,
        locationName: "Érd",
        startedAt: new Date(start),
        expiresAt: new Date(start + p.min * 60_000),
      },
    });
  }
  console.log("Seed kész. Belépés: HA5DEMO / demo1234");
}

main().finally(() => prisma.$disconnect());
