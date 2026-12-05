import "dotenv/config";
import { Mode, PlaceType, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { bandOf } from "../src/util";

const prisma = new PrismaClient();

// Real Hungarian amateur radio repeaters and stations (verify current status/tones before TX)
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
    name: "Gerecse",
    callsign: "HG5RVA",
    lat: 47.686,
    lon: 18.523,
    f: 145.675,
    shift: -0.6,
    mode: "FM",
    tone: "107.2 Hz CTCSS",
    note: "RV54 / R3, 2m FM repeater",
  },
  {
    type: "REPEATER",
    name: "Kőris-hegy (Bakony)",
    callsign: "HG2RVA",
    lat: 47.299,
    lon: 17.775,
    f: 145.7125,
    shift: -0.6,
    mode: "FM",
    tone: "107.2 Hz CTCSS",
    note: "RV57 / R4x, EchoLink 496382",
  },
  {
    type: "REPEATER",
    name: "Debrecen",
    callsign: "HG0RVA",
    lat: 47.5316,
    lon: 21.6273,
    f: 145.6,
    shift: -0.6,
    mode: "FM",
    note: "RV48, 2m repeater",
  },
  {
    type: "REPEATER",
    name: "Zalaegerszeg",
    callsign: "HG1RUA",
    lat: 46.84,
    lon: 16.8439,
    f: 439.3375,
    shift: -7.6,
    mode: "DMR",
    note: "RU747, 70cm digital repeater",
  },
  {
    type: "REPEATER",
    name: "Misina-tető (Pécs)",
    callsign: "HG3RVA",
    lat: 46.1036,
    lon: 18.2342,
    f: 145.775,
    shift: -0.6,
    mode: "FM",
    note: "2m FM repeater",
  },
  {
    type: "REPEATER",
    name: "Galyatető (Mátra)",
    callsign: "HG6RVA",
    lat: 47.9219,
    lon: 19.9144,
    f: 145.625,
    shift: -0.6,
    mode: "FM",
    note: "2m FM repeater",
  },
  {
    type: "PARROT",
    name: "Budapest Simplex Parrot",
    lat: 47.4979,
    lon: 19.0402,
    f: 446.1,
    mode: "FM",
    tone: "None",
    note: "PMR446 simplex test parrot",
  },
  {
    type: "PARROT",
    name: "Pest County Simplex Parrot",
    lat: 47.61,
    lon: 19.3,
    f: 446.075,
    mode: "FM",
    tone: "67.0 Hz CTCSS",
    note: "PMR446 simplex test parrot",
  },
  {
    type: "SDR",
    name: "Budapest KiwiSDR",
    callsign: "HA5SDR",
    lat: 47.481,
    lon: 19.053,
    f: 14.2,
    mode: "SSB",
    note: "0–30 MHz HF receiver",
  },
  {
    type: "SDR",
    name: "Szeged WebSDR",
    callsign: "HA8WEB",
    lat: 46.253,
    lon: 20.1414,
    f: 7.1,
    mode: "SSB",
    note: "HF bands receiver",
  },
  {
    type: "STATION",
    name: "Simonyi Amateur Radio Club (BME Schönherz)",
    callsign: "HA5KFU",
    lat: 47.4733,
    lon: 19.0531,
    f: 145.5,
    mode: "FM",
    note: "University club station, 19th floor",
  },
];

const users = [
  {
    callsign: "HA5DEMO",
    username: "Demo Daniel",
    email: "demo@radiohub.local",
  },
  {
    callsign: "HA5KPB",
    username: "Peter Kovacs",
    email: "peter@radiohub.local",
  },
  {
    callsign: "HA2NAN",
    username: "Anna Nagy",
    email: "anna@radiohub.local",
  },
  {
    callsign: "HA8SZG",
    username: "Gergo Szabo",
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
  for (const u of users) {
    created.push(await prisma.user.create({ data: { ...u, passwordHash } }));
  }
  const [demo, peter, anna, gergo] = created;

  await prisma.user.update({
    where: { id: demo.id },
    data: { role: "ADMIN", bio: "Demo administrator account" },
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
      lat: 47.4979,
      lon: 19.0402,
      loc: "Budapest",
      note: "Monitoring 2m calling frequency",
      hours: 3,
    },
    {
      userId: anna.id,
      f: 438.8,
      mode: "DMR" as Mode,
      lat: 47.6875,
      lon: 17.6504,
      loc: "Gyor",
      note: "Active on TG 216",
      hours: 4,
    },
    {
      userId: gergo.id,
      f: 7.13,
      mode: "CW" as Mode,
      lat: 47.5316,
      lon: 21.6273,
      loc: "Debrecen",
      note: "QRP portable operating",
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

  // Historical check-ins for the demo account (logbook / statistics)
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
        lat: 47.383,
        lon: 18.911,
        locationName: "Erd",
        startedAt: new Date(start),
        expiresAt: new Date(start + p.min * 60_000),
      },
    });
  }

  console.log("Seed complete. Login: demo@radiohub.local / demo1234");
}

main().finally(() => prisma.$disconnect());