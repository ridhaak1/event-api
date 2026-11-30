import Fastify from "fastify";
import { ZodError } from "zod";
import { NotFoundError, ConflictError } from "./lib/errors.js";

export const buildApp = () => {
  const app = Fastify({ logger: true });

  app.get("/health", async () => ({ status: "ok" }));

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({ error: "Validatie mislukt", details: error.issues });
    }
    if (error instanceof NotFoundError) {
      return reply.code(404).send({ error: error.message });
    }
    if (error instanceof ConflictError) {
      return reply.code(409).send({ error: error.message });
    }

    // Fouten van Fastify zelf, bv. ongeldige JSON in de body (die hebben al een statusCode)
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode && statusCode < 500) {
      return reply.code(statusCode).send({ error: (error as Error).message });
    }

    // Al de rest is een onverwachte fout
    request.log.error(error);
    return reply.code(500).send({ error: "Interne serverfout" });
  });

  return app;
};