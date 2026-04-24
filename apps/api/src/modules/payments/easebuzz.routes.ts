import type { FastifyInstance } from "fastify";
import { env } from "../../env.js";
import { handleEasebuzzCallback } from "../student/payments/easebuzz.checkout.js";

export async function easebuzzPublicRoutes(app: FastifyInstance) {
  app.post("/callback", async (request, reply) => {
    const body = (request.body ?? {}) as Record<string, string>;
    const result = await handleEasebuzzCallback(body);
    const paidOk = result.ok && !("failed" in result && result.failed);
    const dest = paidOk
      ? `${env.STUDENT_WEB_ORIGIN.replace(/\/$/, "")}/my-courses?checkout=success`
      : `${env.STUDENT_WEB_ORIGIN.replace(/\/$/, "")}/my-courses?checkout=failed`;
    return reply.code(303).redirect(dest);
  });
}
