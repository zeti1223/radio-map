import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../db";

export async function requireAuth(req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify();
  } catch {
    return reply.code(401).send({ error: "Login required" });
  }
}

export const publicUser = (u: {
  id: number;
  callsign: string | null;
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
  // Optional: empty text = no call sign
  callsign: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9/]{3,12}$/, "Invalid call sign")
    .or(z.literal(""))
    .optional()
    .transform((v) => v || null),
  username: z.string().trim().min(2, "Name is too short").max(40),
  email: z.string().trim().toLowerCase().email("Invalid e-mail"),
  password: z
    .string()
    .min(8, "The password must be at least 8 characters long")
    .max(100),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
});

export async function authRoutes(app: FastifyInstance) {
  app.post("/api/auth/register", async (req, reply) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success)
      return reply.code(400).send({ error: parsed.error.issues[0].message });
    const { callsign, username, email, password } = parsed.data;
    const exists = await prisma.user.findFirst({
      where: { OR: [...(callsign ? [{ callsign }] : []), { email }] },
    });
    if (exists)
      return reply
        .code(409)
        .send({ error: "This call sign or email address is already taken" });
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
    if (!parsed.success)
      return reply.code(400).send({ error: "Incorrect data" });
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });
    if (
      !user ||
      !(await bcrypt.compare(parsed.data.password, user.passwordHash))
    ) {
      return reply.code(401).send({ error: "Invalid e-mail or password" });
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
