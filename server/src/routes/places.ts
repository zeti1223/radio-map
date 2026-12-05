import { FastifyInstance } from "fastify";
import { Mode, PlaceType, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth } from "./auth";
import { MODES, bandOf, bus, num, parseBbox } from "../util";

const placeOut = (p: Prisma.PlaceGetPayload<object>) => ({
  ...p,
  freqMhz: num(p.freqMhz),
  shiftMhz: num(p.shiftMhz),
});

const placeBody = z.object({
  type: z.enum(["REPEATER", "PARROT", "SDR", "STATION"]),
  name: z.string().trim().min(2).max(100),
  callsign: z.string().trim().toUpperCase().max(16).optional(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  freqMhz: z.number().positive().max(10000).optional(),
  shiftMhz: z.number().min(-100).max(100).optional(),
  mode: z.enum(MODES),
  tone: z.string().trim().max(40).optional(),
  note: z.string().trim().max(500).optional(),
});

export async function placeRoutes(app: FastifyInstance) {
  // GET /api/places?bbox=minLon,minLat,maxLon,maxLat&type=REPEATER,SDR&band=2m&mode=FM&q=...
  app.get("/api/places", async (req) => {
    const q = req.query as Record<string, string | undefined>;
    const where: Prisma.PlaceWhereInput = {};
    const bb = parseBbox(q.bbox);
    if (bb) {
      where.lat = { gte: bb.minLat, lte: bb.maxLat };
      where.lon = { gte: bb.minLon, lte: bb.maxLon };
    }
    if (q.type) where.type = { in: q.type.split(",") as PlaceType[] };
    if (q.mode) where.mode = q.mode as Mode;
    if (q.band) where.band = q.band;
    if (q.q)
      where.OR = [{ name: { contains: q.q } }, { callsign: { contains: q.q } }];
    const rows = await prisma.place.findMany({
      where,
      take: 500,
      orderBy: { name: "asc" },
    });
    return rows.map(placeOut);
  });

  // Submit a new location: PENDING until moderated (VERIFIED immediately by the moderator)
  app.post("/api/places", { preHandler: requireAuth }, async (req, reply) => {
    const parsed = placeBody.safeParse(req.body);
    if (!parsed.success)
      return reply.code(400).send({
        error: "Incorrect data: " + parsed.error.issues[0].path.join("."),
      });
    const d = parsed.data;
    const trusted = req.user.role === "MODERATOR" || req.user.role === "ADMIN";
    const place = await prisma.place.create({
      data: {
        ...d,
        band: d.freqMhz ? bandOf(d.freqMhz) : "Other",
        status: trusted ? "VERIFIED" : "PENDING",
        submittedById: req.user.id,
      },
    });
    bus.emit("changed");
    return placeOut(place);
  });

  // Reporting incorrect data; after 2 open reports, the location will be marked as DISPUTED
  app.post(
    "/api/places/:id/reports",
    { preHandler: requireAuth },
    async (req, reply) => {
      const id = Number((req.params as { id: string }).id);
      const parsed = z
        .object({ reason: z.string().trim().min(3).max(500) })
        .safeParse(req.body);
      if (!parsed.success)
        return reply.code(400).send({ error: "Please provide a brief explanation" });
      const place = await prisma.place.findUnique({ where: { id } });
      if (!place)
        return reply.code(404).send({ error: "There is no such location" });
      await prisma.report.create({
        data: { placeId: id, userId: req.user.id, reason: parsed.data.reason },
      });
      const open = await prisma.report.count({
        where: { placeId: id, status: "OPEN" },
      });
      if (open >= 2)
        await prisma.place.update({
          where: { id },
          data: { status: "DISPUTED" },
        });
      return { ok: true };
    },
  );
}
