import type { FastifyInstance } from "fastify";
import {
  ActivityIdParamsSchema,
  CreateActivitySchema,
  ListActivitiesQuerySchema,
  UpdateActivitySchema,
} from "../modules/activities/activities.schemas.js";
import {
  createActivity,
  deleteActivity,
  getActivity,
  listActivities,
  updateActivity,
} from "../modules/activities/activities.service.js";

export const activitiesRoutes = async (app: FastifyInstance) => {
  // Lijst + filters
  app.get("/activities", async (request) => {
    const query = ListActivitiesQuerySchema.parse(request.query);
    return listActivities(query);
  });

  // Detail
  app.get("/activities/:id", async (request) => {
    const { id } = ActivityIdParamsSchema.parse(request.params);
    return getActivity(id);
  });

  // Aanmaken
  app.post("/activities", async (request, reply) => {
    const input = CreateActivitySchema.parse(request.body);
    const activity = await createActivity(input);
    return reply.code(201).send(activity);
  });

  // Aanpassen
  app.patch("/activities/:id", async (request) => {
    const { id } = ActivityIdParamsSchema.parse(request.params);
    const input = UpdateActivitySchema.parse(request.body);
    return updateActivity(id, input);
  });

  // Verwijderen
  app.delete("/activities/:id", async (request, reply) => {
    const { id } = ActivityIdParamsSchema.parse(request.params);
    await deleteActivity(id);
    return reply.code(204).send();
  });
};