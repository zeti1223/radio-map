import { FastifyInstance } from "fastify";
import { bus } from "../util";

// Server-Sent Events: The client reloads the map in response to a “changed” event.
export async function streamRoutes(app: FastifyInstance) {
  app.get("/api/stream", (req, reply) => {
    reply.hijack();
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    reply.raw.write("retry: 5000\n\n");
    const send = () => reply.raw.write("event: changed\ndata: {}\n\n");
    const ping = setInterval(() => reply.raw.write(": ping\n\n"), 25_000);
    bus.on("changed", send);
    req.raw.on("close", () => {
      clearInterval(ping);
      bus.off("changed", send);
    });
  });
}
