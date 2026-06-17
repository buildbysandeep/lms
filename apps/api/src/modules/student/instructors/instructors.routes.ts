import type { FastifyInstance } from "fastify";
import { z } from "zod";
import * as service from "./instructors.service.js";

export async function studentInstructorsRoutes(app: FastifyInstance) {
  app.get("/:slug", async (request) => {
    const { slug } = z.object({ slug: z.string().min(1) }).parse(request.params);
    return service.getPublicInstructorProfile(slug);
  });
}
