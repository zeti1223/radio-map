import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../db";

export async function requireAuth(req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify();
  } catch {
    return reply.code(401).send({ error: "Bejelentkezés szükséges" });
  }
}

export const publicUser = (u: {
  id: number;
  callsign: string;
  username: string;
  role: string;
  bio: string | null;
}) => ({
  id: u.id,
  callsign: u.callsign,
  username: u.username,
  role: u.role,
  bio: u.bio,
});

const registerSchema = z.object({
  callsign: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9/]{3,12}$/, "Érvénytelen hívójel"),
  username: z.string().trim().min(2, "Túl rövid név").max(40),
  email: z.string().trim().email("Érvénytelen e-mail"),
  password: z.string().min(8, "A jelszó legalább 8 karakter").max(100),
});

const loginSchema = z.object({
  callsign: z.string().trim().toUpperCase(),
  password: z.string(),
});

export async function authRoutes(app: FastifyInstance) {
  app.post("/api/auth/register", async (req, reply) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success)
      return reply.code(400).send({ error: parsed.error.issues[0].message });
    const { callsign, username, email, password } = parsed.data;
    const exists = await prisma.user.findFirst({
      where: { OR: [{ callsign }, { email }] },
    });
    if (exists)
      return reply
        .code(409)
        .send({ error: "Ez a hívójel vagy e-mail már foglalt" });
    const user = await prisma.user.create({
      data: {
        callsign,
        username,
        email,
        passwordHash: await bcrypt.hash(password, 10),
      },
    });
    return {
      token: app.jwt.sign(
        { id: user.id, role: user.role },
        { expiresIn: "7d" },
      ),
      user: publicUser(user),
    };
  });

  app.post("/api/auth/login", async (req, reply) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: "Hibás adatok" });
    const user = await prisma.user.findUnique({
      where: { callsign: parsed.data.callsign },
    });
    if (
      !user ||
      !(await bcrypt.compare(parsed.data.password, user.passwordHash))
    ) {
      return reply.code(401).send({ error: "Hibás hívójel vagy jelszó" });
    }
    return {
      token: app.jwt.sign(
        { id: user.id, role: user.role },
        { expiresIn: "7d" },
      ),
      user: publicUser(user),
    };
  });
}
