import { z } from "zod";
import { activityType } from "../../db/schema.js";

const requiredText = (message: string) => z.string({ error: message }).trim().min(1, message);

export const CreateActivitySchema = z.object({
  title: requiredText("Titel is verplicht"),
  description: requiredText("Omschrijving is verplicht"),
  type: z.enum(activityType.enumValues, { error: "Type moet 'opleiding' of 'teamevent' zijn" }),
  location: requiredText("Locatie is verplicht"),
  startsAt: z.coerce
    .date({ error: "Ongeldige datum" })
    .refine((date) => date > new Date(), "Datum moet in de toekomst liggen"),
  maxParticipants: z
    .number({ error: "Max aantal deelnemers moet een getal zijn" })
    .int("Max aantal deelnemers moet een geheel getal zijn")
    .positive("Max aantal deelnemers moet groter dan 0 zijn")
    .max(10000, "Max aantal deelnemers mag maximaal 10000 zijn"),
});

export const UpdateActivitySchema = CreateActivitySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Geef minstens één veld om aan te passen"
);

export const ActivityIdParamsSchema = z.object({
  id: z.uuid("Ongeldig id"),
});

export const ListActivitiesQuerySchema = z.object({
  type: z.enum(activityType.enumValues, { error: "Type moet 'opleiding' of 'teamevent' zijn" }).optional(),
  upcoming: z
    .enum(["true", "false"], { error: "upcoming moet 'true' of 'false' zijn" })
    .transform((value) => value === "true")
    .optional(),
});

export type CreateActivityInput = z.infer<typeof CreateActivitySchema>;
export type UpdateActivityInput = z.infer<typeof UpdateActivitySchema>;
export type ListActivitiesQuery = z.infer<typeof ListActivitiesQuerySchema>;