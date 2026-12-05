import { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db";
import { publicUser, requireAuth } from "./auth";
import { num } from "../util";

export async function meRoutes(app: FastifyInstance) {
  app.addHook("preHandler", async (req, reply) => {
    if (req.url.startsWith("/api/me")) return requireAuth(req, reply);
  });

  app.get("/api/me", async (req, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { equipment: true },
    });
    if (!user)
      return reply.code(404).send({ error: "Nincs ilyen felhasználó" });
    return {
      ...publicUser(user),
      email: user.email,
      equipment: user.equipment,
    };
  });

  app.patch("/api/me", async (req, reply) => {
    const parsed = z
      .object({
        username: z.string().trim().min(2).max(40).optional(),
        callsign: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z0-9/]{3,12}$/)
          .or(z.literal(""))
          .transform((v) => v || null)
          .optional(),
        bio: z.string().trim().max(500).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: "Incorrect data" });
    if (parsed.data.callsign) {
      const taken = await prisma.user.findFirst({
        where: { callsign: parsed.data.callsign, NOT: { id: req.user.id } },
      });
      if (taken)
        return reply.code(409).send({ error: "This call sign is already in use" });
    }
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: parsed.data,
    });
    return publicUser(user);
  });

  app.post("/api/me/equipment", async (req, reply) => {
    const parsed = z
      .object({
        kind: z.enum(["RADIO", "ANTENNA", "OTHER"]),
        name: z.string().trim().min(2).max(100),
      })
      .safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: "Incorrect data" });
    return prisma.equipment.create({
      data: { ...parsed.data, userId: req.user.id },
    });
  });

  app.delete("/api/me/equipment/:id", async (req) => {
    const id = Number((req.params as { id: string }).id);
    await prisma.equipment.deleteMany({ where: { id, userId: req.user.id } });
    return { ok: true };
  });

  // My Radio Log
  app.get("/api/me/checkins", async (req) => {
    const rows = await prisma.checkin.findMany({
      where: { userId: req.user.id },
      orderBy: { startedAt: "desc" },
      take: 200,
    });
    return rows.map((c) => ({ ...c, freqMhz: num(c.freqMhz) }));
  });

  // Statistics: minutes per band and the most common frequencies
  app.get("/api/me/stats", async (req) => {
    const rows = await prisma.checkin.findMany({
      where: { userId: req.user.id },
    });
    const now = Date.now();
    const byBand: Record<string, number> = {};
    const byFreq: Record<string, number> = {};
    let total = 0;
    for (const c of rows) {
      const end = Math.min((c.endedAt ?? c.expiresAt).getTime(), now);
      const min = Math.max(
        0,
        Math.round((end - c.startedAt.getTime()) / 60_000),
      );
      total += min;
      byBand[c.band] = (byBand[c.band] ?? 0) + min;
      const f = (num(c.freqMhz) ?? 0).toFixed(3);
      byFreq[f] = (byFreq[f] ?? 0) + min;
    }
    const sorted = (o: Record<string, number>) =>
      Object.entries(o)
        .map(([key, minutes]) => ({ key, minutes }))
        .sort((a, b) => b.minutes - a.minutes);
    return {
      totalCheckins: rows.length,
      totalMinutes: total,
      byBand: sorted(byBand),
      topFreqs: sorted(byFreq).slice(0, 5),
    };
  });
}
