import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import { authRoutes } from "./routes/auth";
import { placeRoutes } from "./routes/places";
import { checkinRoutes } from "./routes/checkins";
import { meRoutes } from "./routes/me";
import { streamRoutes } from "./routes/stream";

async function main() {
  const secret = process.env.JWT_SECRET;
  if (!secret)
    throw new Error(
      "Hiányzik a JWT_SECRET (másold le a .env.example-t .env néven)",
    );

  const app = Fastify({ logger: true });
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN?.split(",") ?? true,
  });
  await app.register(jwt, { secret });

  app.get("/api/health", async () => ({ ok: true }));
  await app.register(authRoutes);
  await app.register(placeRoutes);
  await app.register(checkinRoutes);
  await app.register(meRoutes);
  await app.register(streamRoutes);

  await app.listen({ port: Number(process.env.PORT ?? 3001), host: "0.0.0.0" });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
