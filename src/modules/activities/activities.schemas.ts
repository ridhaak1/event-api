import { z } from "zod";
import { activityType } from "../../db/schema.js";

export const CreateActivitySchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  type: z.enum(activityType.enumValues),
  location: z.string().trim().min(1),
  startsAt: z.coerce.date().refine((date) => date > new Date(), "Datum moet in de toekomst liggen"),
  maxParticipants: z.number().int().positive(),
});

export const UpdateActivitySchema = CreateActivitySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Geef minstens één veld om aan te passen"
);

export const ActivityIdParamsSchema = z.object({
  id: z.uuid(),
});

export const ListActivitiesQuerySchema = z.object({
  type: z.enum(activityType.enumValues).optional(),
  upcoming: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

export type CreateActivityInput = z.infer<typeof CreateActivitySchema>;
export type UpdateActivityInput = z.infer<typeof UpdateActivitySchema>;
export type ListActivitiesQuery = z.infer<typeof ListActivitiesQuerySchema>;