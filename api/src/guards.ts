import type { FastifyReply, FastifyRequest } from "fastify";
import { auth } from "./auth.js";
import { fromNodeHeaders } from "better-auth/node";

export async function requireBotOrStaff(req: FastifyRequest, reply: FastifyReply) {
  const expected = process.env.BOT_API_KEY;
  const botKey = req.headers["x-bot-key"];

  if (expected && typeof botKey === "string" && botKey === expected) return;

  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (session) return;

  return reply.status(401).send({ error: "unauthorized" });
}

export async function requireStaff(req: FastifyRequest, reply: FastifyReply) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (session) return;
  return reply.status(401).send({ error: "unauthorized" });
}