import type { FastifyInstance } from "fastify";
import {
  CreateEmployeeSchema,
  EmployeeIdParamsSchema,
  UpdateEmployeeSchema,
} from "../modules/employees/employees.schemas.js";
import {
  createEmployee,
  deleteEmployee,
  getEmployee,
  listEmployees,
  updateEmployee,
} from "../modules/employees/employees.service.js";

export const employeesRoutes = async (app: FastifyInstance) => {
  // Lijst
  app.get("/employees", async () => listEmployees());

  // Detail
  app.get("/employees/:id", async (request) => {
    const { id } = EmployeeIdParamsSchema.parse(request.params);
    return getEmployee(id);
  });

  // Aanmaken
  app.post("/employees", async (request, reply) => {
    const input = CreateEmployeeSchema.parse(request.body);
    const employee = await createEmployee(input);
    return reply.code(201).send(employee);
  });

  // Aanpassen
  app.patch("/employees/:id", async (request) => {
    const { id } = EmployeeIdParamsSchema.parse(request.params);
    const input = UpdateEmployeeSchema.parse(request.body);
    return updateEmployee(id, input);
  });

  // Verwijderen
  app.delete("/employees/:id", async (request, reply) => {
    const { id } = EmployeeIdParamsSchema.parse(request.params);
    await deleteEmployee(id);
    return reply.code(204).send();
  });
};
