import { z } from "zod";

// Helper: verplichte tekst (ontbreekt, leeg of alleen spaties → zelfde boodschap)
const requiredText = (message: string) => z.string({ error: message }).trim().min(1, message);

// Body voor POST /employees
export const CreateEmployeeSchema = z.object({
  firstName: requiredText("Voornaam is verplicht"),
  lastName: requiredText("Achternaam is verplicht"),
  email: z
    .string({ error: "E-mail is verplicht" })
    .trim()
    .toLowerCase()
    .pipe(z.email("Ongeldig e-mailadres")),
});

export const UpdateEmployeeSchema = CreateEmployeeSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Geef minstens één veld om aan te passen"
);

export const EmployeeIdParamsSchema = z.object({
  id: z.uuid("Ongeldig id"),
});

export type CreateEmployeeInput = z.infer<typeof CreateEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof UpdateEmployeeSchema>;