import { FastifyInstance } from "fastify";
import { Mode, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth } from "./auth";
import { MODES, bandOf, bus, fuzz, num, parseBbox } from "../util";

type CheckinWithUser = Prisma.CheckinGetPayload<{
  include: { user: { select: { callsign: true; username: true } } };
}>;

const checkinOut = (c: CheckinWithUser) => ({ ...c, freqMhz: num(c.freqMhz) });

const checkinBody = z.object({
  freqMhz: z.number().positive().max(10000),
  mode: z.enum(MODES),
  durationMin: z.number().int().min(5).max(720),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  locationName: z.string().trim().max(100).optional(),
  note: z.string().trim().max(300).optional(),
});

const withUser = {
  user: { select: { callsign: true, username: true } },
} as const;

export async function checkinRoutes(app: FastifyInstance) {
  // Aktív rádiósok (a térképhez): lejárt / befejezett check-in nem látszik
  app.get("/api/checkins/active", async (req) => {
    const q = req.query as Record<string, string | undefined>;
    const where: Prisma.CheckinWhereInput = {
      expiresAt: { gt: new Date() },
      endedAt: null,
    };
    const bb = parseBbox(q.bbox);
    if (bb) {
      where.lat = { gte: bb.minLat, lte: bb.maxLat };
      where.lon = { gte: bb.minLon, lte: bb.maxLon };
    }
    if (q.mode) where.mode = q.mode as Mode;
    if (q.band) where.band = q.band;
    if (q.q)
      where.user = {
        OR: [{ callsign: { contains: q.q } }, { username: { contains: q.q } }],
      };
    const rows = await prisma.checkin.findMany({
      where,
      include: withUser,
      take: 500,
      orderBy: { startedAt: "desc" },
    });
    return rows.map(checkinOut);
  });

  // Új check-in; a felhasználó korábbi aktív check-injét lezárjuk
  app.post("/api/checkins", { preHandler: requireAuth }, async (req, reply) => {
    const parsed = checkinBody.safeParse(req.body);
    if (!parsed.success)
      return reply
        .code(400)
        .send({
          error: "Hibás adatok: " + parsed.error.issues[0].path.join("."),
        });
    const d = parsed.data;
    const now = new Date();
    await prisma.checkin.updateMany({
      where: { userId: req.user.id, endedAt: null, expiresAt: { gt: now } },
      data: { endedAt: now },
    });
    const created = await prisma.checkin.create({
      data: {
        userId: req.user.id,
        freqMhz: d.freqMhz,
        mode: d.mode,
        band: bandOf(d.freqMhz),
        lat: fuzz(d.lat),
        lon: fuzz(d.lon),
        locationName: d.locationName,
        note: d.note,
        startedAt: now,
        expiresAt: new Date(now.getTime() + d.durationMin * 60_000),
      },
      include: withUser,
    });
    bus.emit("changed");
    return checkinOut(created);
  });

  // Aktív check-in befejezése
  app.post("/api/checkins/end", { preHandler: requireAuth }, async (req) => {
    const now = new Date();
    await prisma.checkin.updateMany({
      where: { userId: req.user.id, endedAt: null, expiresAt: { gt: now } },
      data: { endedAt: now },
    });
    bus.emit("changed");
    return { ok: true };
  });
}
