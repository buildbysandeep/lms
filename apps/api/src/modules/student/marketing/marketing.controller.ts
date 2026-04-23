import type { FastifyRequest } from "fastify";
import * as service from "./marketing.service.js";

export async function getHome(_request: FastifyRequest) {
  return service.getMarketingHome();
}
