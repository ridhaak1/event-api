import type { FastifyInstance } from "fastify";
import { activitiesRoutes } from "./activities.routes.js";
import { employeesRoutes } from "./employees.routes.js";
import { registrationsRoutes } from "./registrations.routes.js";

export function registerRoutes(app: FastifyInstance) {
  app.register(activitiesRoutes);
  app.register(employeesRoutes);
  app.register(registrationsRoutes);
}
