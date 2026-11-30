import Fastify from "fastify";
import { ZodError } from "zod";
import { NotFoundError, ConflictError } from "./lib/errors.js";
import { activitiesRoutes } from "./modules/activities/activities.routes.js";
import { employeesRoutes } from "./modules/employees/employees.routes.js";
import { registrationsRoutes } from "./modules/registrations/registrations.routes.js";

export const buildApp = () => {
  const app = Fastify({ logger: true });

  app.get("/health", async () => ({ status: "ok" }));

  app.setErrorHandler((error, request, reply) => {
    // Ongeldige invoer → 400 met per veld een duidelijke boodschap
    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: "Ongeldige invoer",
        details: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    if (error instanceof NotFoundError) {
      return reply.code(404).send({ error: error.message });
    }
    if (error instanceof ConflictError) {
      return reply.code(409).send({ error: error.message });
    }

    // Fouten van Fastify zelf, bv. ongeldige JSON in de body
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode && statusCode < 500) {
      return reply.code(statusCode).send({ error: (error as Error).message });
    }

    // Onverwachte fout
    request.log.error(error);
    return reply.code(500).send({ error: "Interne serverfout" });
  });

  app.setNotFoundHandler((request, reply) => {
    return reply.code(404).send({ error: "Route niet gevonden" });
  });

  // Routes
  app.register(activitiesRoutes);
  app.register(employeesRoutes);
  app.register(registrationsRoutes);

  return app;
};