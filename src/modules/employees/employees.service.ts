import { asc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import { employees } from "../../db/schema.js";
import { ConflictError, NotFoundError, getPgErrorCode, PG_UNIQUE_VIOLATION } from "../../lib/errors.js";
import type { CreateEmployeeInput, UpdateEmployeeInput } from "./employees.schemas.js";

const EMAIL_TAKEN = "Er bestaat al een medewerker met dit e-mailadres";
const NOT_FOUND = "Medewerker niet gevonden";

// LIJST
export const listEmployees = async () => {
  return db.select().from(employees).orderBy(asc(employees.lastName), asc(employees.firstName));
};

// DETAIL
export const getEmployee = async (id: string) => {
  const [employee] = await db.select().from(employees).where(eq(employees.id, id));
  if (!employee) throw new NotFoundError(NOT_FOUND);
  return employee;
};

// AANMAKEN
export const createEmployee = async (input: CreateEmployeeInput) => {
  try {
    const [employee] = await db.insert(employees).values(input).returning();
    return employee;
  } catch (err) {
    if (getPgErrorCode(err) === PG_UNIQUE_VIOLATION) throw new ConflictError(EMAIL_TAKEN);
    throw err;
  }
};

// AANPASSEN
export const updateEmployee = async (id: string, input: UpdateEmployeeInput) => {
  try {
    const [employee] = await db.update(employees).set(input).where(eq(employees.id, id)).returning();
    if (!employee) throw new NotFoundError(NOT_FOUND);
    return employee;
  } catch (err) {
    if (getPgErrorCode(err) === PG_UNIQUE_VIOLATION) throw new ConflictError(EMAIL_TAKEN);
    throw err;
  }
};

// VERWIJDEREN
export const deleteEmployee = async (id: string) => {
  const [deleted] = await db
    .delete(employees)
    .where(eq(employees.id, id))
    .returning({ id: employees.id });
  if (!deleted) throw new NotFoundError(NOT_FOUND);
};