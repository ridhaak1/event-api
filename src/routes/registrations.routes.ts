import type { FastifyInstance } from "fastify";
import { ActivityIdParamsSchema } from "../schemas/activities.schemas.js";
import { EmployeeIdParamsSchema } from "../schemas/employees.schemas.js";
import { CancelRegistrationParamsSchema, RegisterBodySchema } from "../schemas/registrations.schemas.js";
import {
  cancelRegistration,
  listEmployeeActivities,
  listParticipants,
  registerEmployee,
} from "../services/registrations.service.js";

export const registrationsRoutes = async (app: FastifyInstance) => {
  // Inschrijven
  app.post("/activities/:id/registrations", async (request, reply) => {
    const { id } = ActivityIdParamsSchema.parse(request.params);
    const { employeeId } = RegisterBodySchema.parse(request.body);
    const registration = await registerEmployee(id, employeeId);
    return reply.code(201).send(registration);
  });

  // Annuleren
  app.delete("/activities/:id/registrations/:employeeId", async (request, reply) => {
    const { id, employeeId } = CancelRegistrationParamsSchema.parse(request.params);
    await cancelRegistration(id, employeeId);
    return reply.code(204).send();
  });

  // Deelnemers van een activiteit
  app.get("/activities/:id/registrations", async (request) => {
    const { id } = ActivityIdParamsSchema.parse(request.params);
    return listParticipants(id);
  });

  // Activiteiten van een medewerker
  app.get("/employees/:id/activities", async (request) => {
    const { id } = EmployeeIdParamsSchema.parse(request.params);
    return listEmployeeActivities(id);
  });
};