import { z } from "zod";

// Body voor POST /activities/:id/registrations
export const RegisterBodySchema = z.object({
  employeeId: z.uuid("Ongeldig medewerker-id"),
});

// URL-params voor DELETE /activities/:id/registrations/:employeeId
export const CancelRegistrationParamsSchema = z.object({
  id: z.uuid("Ongeldig activiteit-id"),
  employeeId: z.uuid("Ongeldig medewerker-id"),
});