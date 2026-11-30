import { and, asc, count, eq, gt, type SQL } from "drizzle-orm";
import { db } from "../../db/client.js";
import { activities, registrations } from "../../db/schema.js";
import { ConflictError, NotFoundError, getPgErrorCode, PG_FOREIGN_KEY_VIOLATION } from "../../lib/errors.js";
import type { CreateActivityInput, UpdateActivityInput, ListActivitiesQuery } from "./activities.schemas.js";

// LIJST + filters
export const listActivities = async (query: ListActivitiesQuery) => {
  const filters: SQL[] = [];
  if (query.type) filters.push(eq(activities.type, query.type));
  if (query.upcoming) filters.push(gt(activities.startsAt, new Date()));

  return db.select().from(activities).where(and(...filters)).orderBy(asc(activities.startsAt));
};

// DETAIL + vrije plaatsen
export const getActivity = async (id: string) => {
  const [activity] = await db.select().from(activities).where(eq(activities.id, id));
  if (!activity) throw new NotFoundError("Activiteit niet gevonden");

  const [result] = await db
    .select({ count: count() })
    .from(registrations)
    .where(eq(registrations.activityId, id));
  const registeredCount = result?.count ?? 0;

  return {
    ...activity,
    registeredCount,
    availableSpots: activity.maxParticipants - registeredCount,  //vrij plaatsen
  };
};

// AANMAKEN
export const createActivity = async (input: CreateActivityInput) => {
  const [activity] = await db.insert(activities).values(input).returning();
  return activity;
};

// AANPASSEN
export const updateActivity = async (id: string, input: UpdateActivityInput) => {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select({ id: activities.id })
      .from(activities)
      .where(eq(activities.id, id))
      .for("update");
    if (!current) throw new NotFoundError("Activiteit niet gevonden");

    if (input.maxParticipants !== undefined) {
      const [result] = await tx
        .select({ count: count() })
        .from(registrations)
        .where(eq(registrations.activityId, id));
      const registeredCount = result?.count ?? 0;

      if (input.maxParticipants < registeredCount) {
        throw new ConflictError(
          `Max aantal deelnemers kan niet lager zijn dan het aantal inschrijvingen (${registeredCount})`
        );
      }
    }

    // 3. Aanpassen
    const [activity] = await tx.update(activities).set(input).where(eq(activities.id, id)).returning();
    return activity;
  });
};

// VERWIJDEREN
export const deleteActivity = async (id: string) => {
  try {
    const [deleted] = await db
      .delete(activities)
      .where(eq(activities.id, id))
      .returning({ id: activities.id });
    if (!deleted) throw new NotFoundError("Activiteit niet gevonden");
  } catch (err) {
    if (getPgErrorCode(err) === PG_FOREIGN_KEY_VIOLATION) {
      throw new ConflictError("Activiteit heeft nog inschrijvingen");
    }
    throw err;
  }
};