import { and, asc, count, eq, getTableColumns } from "drizzle-orm";
import { db } from "../../db/client.js";
import { activities, employees, registrations } from "../../db/schema.js";
import { ConflictError, NotFoundError, getPgErrorCode, PG_UNIQUE_VIOLATION, PG_FOREIGN_KEY_VIOLATION } from "../../lib/errors.js";

const ACTIVITY_NOT_FOUND = "Activiteit niet gevonden";
const EMPLOYEE_NOT_FOUND = "Medewerker niet gevonden";
const ALREADY_REGISTERED = "Medewerker is al ingeschreven voor deze activiteit";

// INSCHRIJVEN
export const registerEmployee = async (activityId: string, employeeId: string) => {
  try {
    return await db.transaction(async (tx) => {

      const [activity] = await tx
        .select()
        .from(activities)
        .where(eq(activities.id, activityId))
        .for("update");

      if (!activity) throw new NotFoundError(ACTIVITY_NOT_FOUND);

      const [employee] = await tx
        .select({ id: employees.id })
        .from(employees)
        .where(eq(employees.id, employeeId));

      if (!employee) throw new NotFoundError(EMPLOYEE_NOT_FOUND);

      if (activity.startsAt <= new Date()) {
        throw new ConflictError("Activiteit is al voorbij");
      }

      const [existing] = await tx
        .select({ id: registrations.id })
        .from(registrations)
        .where(and(eq(registrations.activityId, activityId), eq(registrations.employeeId, employeeId)));
      if (existing) throw new ConflictError(ALREADY_REGISTERED);

      const [result] = await tx
        .select({ count: count() })
        .from(registrations)
        .where(eq(registrations.activityId, activityId));
      if ((result?.count ?? 0) >= activity.maxParticipants) {
        throw new ConflictError("Activiteit is volzet");
      }

      const [registration] = await tx
        .insert(registrations)
        .values({ activityId, employeeId })
        .returning();
      return registration;
    });
  } catch (err) {
    const code = getPgErrorCode(err);
    if (code === PG_UNIQUE_VIOLATION) throw new ConflictError(ALREADY_REGISTERED);
    if (code === PG_FOREIGN_KEY_VIOLATION) throw new NotFoundError(EMPLOYEE_NOT_FOUND);
    throw err;
  }
};

// ANNULEREN
export const cancelRegistration = async (activityId: string, employeeId: string) => {
  // 1. Activiteit ophalen
  const [activity] = await db
    .select({ startsAt: activities.startsAt })
    .from(activities)
    .where(eq(activities.id, activityId));
  if (!activity) throw new NotFoundError(ACTIVITY_NOT_FOUND);

  if (activity.startsAt <= new Date()) {
    throw new ConflictError("Een inschrijving voor een voorbije activiteit kan niet geannuleerd worden");
  }

  // 3. Verwijderen
  const [deleted] = await db
    .delete(registrations)
    .where(and(eq(registrations.activityId, activityId), eq(registrations.employeeId, employeeId)))
    .returning({ id: registrations.id });
  if (!deleted) throw new NotFoundError("Inschrijving niet gevonden");
};

// DEELNEMERS van een activiteit
export const listParticipants = async (activityId: string) => {
  const [activity] = await db
    .select({ id: activities.id })
    .from(activities)
    .where(eq(activities.id, activityId));
  if (!activity) throw new NotFoundError(ACTIVITY_NOT_FOUND);

  return db
    .select({ ...getTableColumns(employees), registeredAt: registrations.createdAt })
    .from(registrations)
    .innerJoin(employees, eq(registrations.employeeId, employees.id))
    .where(eq(registrations.activityId, activityId))
    .orderBy(asc(employees.lastName));
};

// ACTIVITEITEN van een medewerker
export const listEmployeeActivities = async (employeeId: string) => {
  const [employee] = await db
    .select({ id: employees.id })
    .from(employees)
    .where(eq(employees.id, employeeId));
  if (!employee) throw new NotFoundError(EMPLOYEE_NOT_FOUND);

  return db
    .select({ ...getTableColumns(activities), registeredAt: registrations.createdAt })
    .from(registrations)
    .innerJoin(activities, eq(registrations.activityId, activities.id))
    .where(eq(registrations.employeeId, employeeId))
    .orderBy(asc(activities.startsAt));
};