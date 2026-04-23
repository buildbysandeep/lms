import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./help.service.js";

const listQuery = z.object({ q: z.string().optional() });
const ticketSchema = z.object({
  subject: z.string().min(3).max(200),
  body: z.string().min(5).max(5000),
  category: z.string().optional(),
});

export async function home(request: FastifyRequest) {
  const q = listQuery.parse(request.query ?? {});
  return service.getHelpHome(q.q);
}

export async function getArticle(request: FastifyRequest) {
  const { slug } = request.params as { slug: string };
  const article = await service.getArticle(slug);
  return { article };
}

export async function submitTicket(request: FastifyRequest) {
  const body = ticketSchema.parse(request.body);
  const studentId = request.currentUser!.studentProfileId!;
  const ticket = await service.submitTicket(studentId, body);
  return { ticket };
}

export async function listTickets(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  const tickets = await service.listTickets(studentId);
  return { tickets };
}
