import { createApp, createRouter, toNodeListener } from "h3";
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createJwt } from "~~/server/utils/jwt";
import {
  addProjectMember,
  assignTask,
  createTestUser,
} from "./helpers/factories";
import docs from "~~/server/routes/docs.get";
import openapiJson from "~~/server/routes/api-docs/openapi.json";

// Mount the actual Nitro API handlers in a small H3 server. This lets these
// tests exercise HTTP parsing, route params, auth, services, and PostgreSQL.
const handlers = (
  import.meta as unknown as {
    glob: (
      pattern: string,
      options: { eager: true },
    ) => Record<string, unknown>;
  }
).glob("../../server/api/**/*.ts", { eager: true });
const router = createRouter();
const routes: Array<{ method: string; path: string }> = [];

for (const [file, imported] of Object.entries(handlers)) {
  const match = file.match(/\/api\/(.+)\.(get|post|patch|delete)\.ts$/);
  if (!match) continue;

  const [, filePath, method] = match;
  const path = `/api/${filePath!}`
    .replace(/\/index$/, "")
    .replace(/\[([^\]]+)\]/g, ":$1");
  const handler = (imported as { default: Parameters<typeof router.add>[1] })
    .default;
  router.add(path, handler, method as "get" | "post" | "patch" | "delete");
  routes.push({ method: method!.toUpperCase(), path });
}

const app = createApp();
app.use(router);
app.use("/docs", docs);
app.use("/api-docs/openapi.json", openapiJson);
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = createServer(toNodeListener(app));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No server address");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

async function request(
  path: string,
  method = "GET",
  cookie?: string,
  body?: unknown,
) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe("API route coverage", () => {
  it("serves the API documentation and OpenAPI schema", async () => {
    const docsResponse = await request("/docs");
    expect(docsResponse.status).toBe(200);
    expect(await docsResponse.text()).toContain("Workly API");

    const schemaResponse = await request("/api-docs/openapi.json");
    expect(schemaResponse.status).toBe(200);
    expect(await schemaResponse.json()).toMatchObject({
      openapi: "3.0.3",
      info: { title: "Workly API" },
    });
  });

  it("discovers and mounts the complete server API", () => {
    expect(routes.length).toBeGreaterThanOrEqual(40);
    expect(
      new Set(routes.map(({ method, path }) => `${method} ${path}`)).size,
    ).toBe(routes.length);
  });

  it.each(
    routes.filter(
      ({ path, method }) =>
        !["/api/auth/register", "/api/auth/login", "/api/auth/logout"].includes(
          path,
        ) || method !== "POST",
    ),
  )("$method $path requires authentication", async ({ method, path }) => {
    const response = await request(
      path.replace(/:[^/]+/g, "00000000-0000-0000-0000-000000000001"),
      method,
    );
    expect(response.status).toBe(401);
  });

  it("enforces role restrictions and permits authorized project and task CRUD", async () => {
    const worker = await createTestUser({ role: "worker" });
    const manager = await createTestUser({ role: "manager" });
    const workerToken = await createJwt({
      userId: worker.id,
      role: worker.role,
    });
    const managerToken = await createJwt({
      userId: manager.id,
      role: manager.role,
    });

    const forbidden = await request(
      "/api/projects",
      "POST",
      `auth_token=${workerToken}`,
      { name: "Forbidden" },
    );
    expect(forbidden.status).toBe(403);

    const createdProject = await request(
      "/api/projects",
      "POST",
      `auth_token=${managerToken}`,
      {
        name: "Integration project",
        description: "Created over HTTP",
      },
    );
    expect(createdProject.status).toBe(200);
    const project = await createdProject.json();
    await addProjectMember(project.id, worker.id);

    const createdTask = await request(
      "/api/tasks",
      "POST",
      `auth_token=${managerToken}`,
      {
        title: "Integration task",
        projectId: project.id,
      },
    );
    expect(createdTask.status).toBe(200);
    const task = await createdTask.json();
    await assignTask(task.id, worker.id);

    const fetchedTask = await request(
      `/api/tasks/${task.id}`,
      "GET",
      `auth_token=${workerToken}`,
    );
    expect(fetchedTask.status).toBe(200);
    expect(await fetchedTask.json()).toMatchObject({
      id: task.id,
      title: "Integration task",
    });

    const deletedTask = await request(
      `/api/tasks/${task.id}`,
      "DELETE",
      `auth_token=${managerToken}`,
    );
    expect(deletedTask.status).toBe(200);
    const deletedProject = await request(
      `/api/projects/${project.id}`,
      "DELETE",
      `auth_token=${managerToken}`,
    );
    expect(deletedProject.status).toBe(200);
  });

  it("serves authenticated catalog and list endpoints", async () => {
    const user = await createTestUser({ role: "admin" });
    const token = await createJwt({ userId: user.id, role: user.role });
    const cookie = `auth_token=${token}`;

    for (const path of [
      "/api/roles",
      "/api/users",
      "/api/users/stats",
      "/api/projects",
      "/api/projects/available",
      "/api/tasks",
      "/api/tasks/grouped",
      "/api/meetings",
      "/api/project-members",
      "/api/dashboard/stats",
      "/api/dashboard/tasks",
    ]) {
      const response = await request(path, "GET", cookie);
      expect(response.status, `${path} returned ${await response.text()}`).toBe(
        200,
      );
    }
  });

  it("creates and manages task comments and project meetings over HTTP", async () => {
    const manager = await createTestUser({ role: "manager" });
    const token = await createJwt({ userId: manager.id, role: manager.role });
    const cookie = `auth_token=${token}`;
    const projectResponse = await request("/api/projects", "POST", cookie, {
      name: "Calendar and comments",
    });
    const project = await projectResponse.json();
    const taskResponse = await request("/api/tasks", "POST", cookie, {
      projectId: project.id,
      title: "Write integration tests",
    });
    const task = await taskResponse.json();

    const commentResponse = await request(
      `/api/tasks/${task.id}/comments`,
      "POST",
      cookie,
      { content: "  First comment  " },
    );
    expect(commentResponse.status).toBe(200);
    const comment = await commentResponse.json();
    expect(comment.content).toBe("First comment");

    const commentsResponse = await request(
      `/api/tasks/${task.id}/comments`,
      "GET",
      cookie,
    );
    expect(await commentsResponse.json()).toEqual([
      expect.objectContaining({ id: comment.id }),
    ]);

    const editComment = await request(
      `/api/tasks/${task.id}/comments/${comment.id}`,
      "PATCH",
      cookie,
      { content: "Edited" },
    );
    expect(editComment.status).toBe(200);
    expect(await editComment.json()).toMatchObject({ content: "Edited" });

    const meetingResponse = await request("/api/meetings", "POST", cookie, {
      projectId: project.id,
      title: "Planning",
      startAt: "2027-01-10T10:00:00.000Z",
      endAt: "2027-01-10T11:00:00.000Z",
    });
    expect(meetingResponse.status).toBe(200);
    const meeting = await meetingResponse.json();

    const updateMeeting = await request(
      `/api/meetings/${meeting.id}`,
      "PATCH",
      cookie,
      {
        title: "Updated planning",
      },
    );
    expect(updateMeeting.status).toBe(200);
    expect(await updateMeeting.json()).toMatchObject({
      title: "Updated planning",
    });

    const deleteComment = await request(
      `/api/tasks/${task.id}/comments/${comment.id}`,
      "DELETE",
      cookie,
    );
    const deleteMeeting = await request(
      `/api/meetings/${meeting.id}`,
      "DELETE",
      cookie,
    );
    expect(deleteComment.status).toBe(200);
    expect(deleteMeeting.status).toBe(200);
  });

  it("creates, reads, updates, and deletes users with the expected permissions", async () => {
    const admin = await createTestUser({ role: "admin" });
    const token = await createJwt({ userId: admin.id, role: admin.role });
    const cookie = `auth_token=${token}`;

    const createdResponse = await request("/api/users", "POST", cookie, {
      name: "Managed user",
      email: "managed-user@test.local",
      position: "Designer",
    });
    expect(createdResponse.status).toBe(200);
    const created = await createdResponse.json();

    const fetched = await request(`/api/users/${created.id}`, "GET", cookie);
    expect(await fetched.json()).toMatchObject({
      name: "Managed user",
      position: "Designer",
    });

    const updated = await request(`/api/users/${created.id}`, "PATCH", cookie, {
      name: "Updated user",
    });
    expect(updated.status).toBe(200);
    expect(await updated.json()).toMatchObject({ name: "Updated user" });

    const deleted = await request(`/api/users/${created.id}`, "DELETE", cookie);
    expect(deleted.status).toBe(200);
    expect(await deleted.json()).toMatchObject({ id: created.id });
  });

  it("covers project membership, nested project resources, task assignment, updates, and logs", async () => {
    const manager = await createTestUser({ role: "manager" });
    const worker = await createTestUser({ role: "worker" });
    const managerToken = await createJwt({
      userId: manager.id,
      role: manager.role,
    });
    const workerToken = await createJwt({
      userId: worker.id,
      role: worker.role,
    });
    const managerCookie = `auth_token=${managerToken}`;
    const workerCookie = `auth_token=${workerToken}`;

    const projectResponse = await request(
      "/api/projects",
      "POST",
      managerCookie,
      {
        name: "Membership project",
      },
    );
    const project = await projectResponse.json();
    const projectDetails = await request(
      `/api/projects/${project.id}`,
      "GET",
      managerCookie,
    );
    expect(projectDetails.status).toBe(200);
    expect(await projectDetails.json()).toMatchObject({ id: project.id });
    const added = await request("/api/project-members", "POST", managerCookie, {
      projectId: project.id,
      members: [{ userId: worker.id, role: "developer" }],
    });
    expect(added.status).toBe(200);
    const membership = (await added.json())[0];

    const datedTaskResponse = await request(
      "/api/tasks",
      "POST",
      managerCookie,
      {
        projectId: project.id,
        title: "Task with initial assignee",
        assigneeIds: [worker.id],
        startDate: "2026-12-01T00:00:00.000Z",
        endDate: "2026-12-10T00:00:00.000Z",
      },
    );
    expect(datedTaskResponse.status).toBe(200);
    const datedTask = await datedTaskResponse.json();
    expect(datedTask.assignees).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: worker.id })]),
    );

    const outsider = await createTestUser({ role: "worker" });
    const invalidAssigneeTask = await request(
      "/api/tasks",
      "POST",
      managerCookie,
      {
        projectId: project.id,
        title: "Invalid assignee",
        assigneeIds: [outsider.id],
      },
    );
    expect(invalidAssigneeTask.status).toBe(400);

    const memberList = await request(
      `/api/projects/${project.id}/members`,
      "GET",
      managerCookie,
    );
    expect(memberList.status).toBe(200);
    const projectMemberRows = await memberList.json();
    expect(projectMemberRows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          user: expect.objectContaining({ id: worker.id }),
        }),
      ]),
    );

    const availableUsers = await request(
      `/api/projects/${project.id}/available-users`,
      "GET",
      managerCookie,
    );
    expect(availableUsers.status).toBe(200);
    const availableUserRows = await availableUsers.json();
    expect(
      availableUserRows.some((row: { id: string }) => row.id === worker.id),
    ).toBe(false);

    const projectUpdated = await request(
      `/api/projects/${project.id}`,
      "PATCH",
      managerCookie,
      {
        description: "Updated through HTTP",
      },
    );
    expect(projectUpdated.status).toBe(200);
    expect(await projectUpdated.json()).toMatchObject({
      description: "Updated through HTTP",
    });

    const taskResponse = await request("/api/tasks", "POST", managerCookie, {
      projectId: project.id,
      title: "Assigned task",
    });
    const task = await taskResponse.json();
    const assign = await request(
      `/api/tasks/${task.id}/assignees`,
      "POST",
      managerCookie,
      {
        userId: worker.id,
      },
    );
    expect(assign.status).toBe(200);

    const assignees = await request(
      `/api/tasks/${task.id}/assignees`,
      "GET",
      workerCookie,
    );
    expect(await assignees.json()).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: worker.id })]),
    );

    const workerUpdate = await request(
      `/api/tasks/${task.id}`,
      "PATCH",
      workerCookie,
      {
        status: "in_progress",
      },
    );
    expect(workerUpdate.status).toBe(200);

    const managerUpdate = await request(
      `/api/tasks/${task.id}`,
      "PATCH",
      managerCookie,
      {
        title: "Renamed task",
        assigneeIds: [],
      },
    );
    expect(managerUpdate.status).toBe(200);
    expect(await managerUpdate.json()).toMatchObject({ title: "Renamed task" });

    const projectTasks = await request(
      `/api/projects/${project.id}/tasks`,
      "GET",
      managerCookie,
    );
    expect(projectTasks.status).toBe(200);
    const workerProjects = await request(
      "/api/projects/available",
      "GET",
      workerCookie,
    );
    expect(workerProjects.status).toBe(200);
    expect(
      (await workerProjects.json()).some(
        (row: { id: string }) => row.id === project.id,
      ),
    ).toBe(true);
    const logs = await request(
      `/api/tasks/${task.id}/logs`,
      "GET",
      managerCookie,
    );
    expect(logs.status).toBe(200);
    expect((await logs.json()).length).toBeGreaterThan(0);
    const grouped = await request(
      `/api/users/${worker.id}/grouped-tasks`,
      "GET",
      managerCookie,
    );
    expect(grouped.status).toBe(200);
    const workerGrouped = await request(
      "/api/tasks/grouped",
      "GET",
      workerCookie,
    );
    expect(workerGrouped.status).toBe(200);
    const workerTaskList = await request("/api/tasks", "GET", workerCookie);
    expect(workerTaskList.status).toBe(200);
    expect((await workerTaskList.json()).tasks).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: datedTask.id })]),
    );
    const personalStats = await request(
      `/api/users/${worker.id}/personal-stats`,
      "GET",
      managerCookie,
    );
    expect(personalStats.status).toBe(200);
    const workerDashboard = await request(
      "/api/dashboard/stats",
      "GET",
      workerCookie,
    );
    expect(workerDashboard.status).toBe(200);
    const managerDashboardTasks = await request(
      "/api/dashboard/tasks",
      "GET",
      managerCookie,
    );
    expect(managerDashboardTasks.status).toBe(200);

    await request(`/api/tasks/${task.id}/assignees`, "POST", managerCookie, {
      userId: worker.id,
    });
    const removeAssignment = await request(
      `/api/tasks/${task.id}/assignees/${worker.id}`,
      "DELETE",
      managerCookie,
    );
    expect(removeAssignment.status).toBe(200);
    const noLongerAssigned = await request(
      `/api/tasks/${task.id}`,
      "GET",
      workerCookie,
    );
    expect(noLongerAssigned.status).toBe(404);
    const secondProjectResponse = await request(
      "/api/projects",
      "POST",
      managerCookie,
      {
        name: "Destination project",
      },
    );
    const secondProject = await secondProjectResponse.json();
    const moveTask = await request(
      `/api/tasks/${task.id}`,
      "PATCH",
      managerCookie,
      {
        projectId: secondProject.id,
      },
    );
    expect(moveTask.status).toBe(200);
    expect(await moveTask.json()).toMatchObject({
      projectId: secondProject.id,
    });
    const roleUpdate = await request(
      "/api/project-members/role",
      "PATCH",
      managerCookie,
      {
        projectId: project.id,
        userId: worker.id,
        role: "tester",
      },
    );
    expect(roleUpdate.status).toBe(200);
    const removeMember = await request(
      `/api/project-members/${membership.id}`,
      "DELETE",
      managerCookie,
    );
    expect(removeMember.status).toBe(200);
    const removeDatedTask = await request(
      `/api/tasks/${datedTask.id}`,
      "DELETE",
      managerCookie,
    );
    expect(removeDatedTask.status).toBe(200);
  });

  it("lets admins assign permitted roles and prevents managers from changing other users", async () => {
    const admin = await createTestUser({ role: "admin" });
    const worker = await createTestUser({ role: "worker" });
    const manager = await createTestUser({ role: "manager" });
    const adminToken = await createJwt({ userId: admin.id, role: admin.role });
    const managerToken = await createJwt({
      userId: manager.id,
      role: manager.role,
    });

    const changed = await request(
      `/api/users/${worker.id}/role`,
      "PATCH",
      `auth_token=${adminToken}`,
      {
        role: "manager",
      },
    );
    expect(changed.status).toBe(200);
    expect(await changed.json()).toMatchObject({ role: "manager" });

    const forbidden = await request(
      `/api/users/${worker.id}`,
      "PATCH",
      `auth_token=${managerToken}`,
      {
        name: "Should not work",
      },
    );
    expect(forbidden.status).toBe(403);

    const stats = await request(
      "/api/users/stats",
      "GET",
      `auth_token=${adminToken}`,
    );
    expect(stats.status).toBe(200);
    const dashboardStats = await request(
      "/api/dashboard/stats",
      "GET",
      `auth_token=${adminToken}`,
    );
    expect(dashboardStats.status).toBe(200);
    const dashboardTasks = await request(
      "/api/dashboard/tasks",
      "GET",
      `auth_token=${adminToken}`,
    );
    expect(dashboardTasks.status).toBe(200);
  });

  it("validates upload and image deletion requests before contacting storage", async () => {
    const worker = await createTestUser({ role: "worker" });
    const token = await createJwt({ userId: worker.id, role: worker.role });
    const cookie = `auth_token=${token}`;

    const noFile = await request("/api/uploads/image", "POST", cookie);
    expect(noFile.status).toBe(400);
    const noPath = await request("/api/uploads/image", "DELETE", cookie, {});
    expect(noPath.status).toBe(400);
  });

  it("returns not found for missing resources across CRUD endpoints", async () => {
    const admin = await createTestUser({ role: "admin" });
    const token = await createJwt({ userId: admin.id, role: admin.role });
    const cookie = `auth_token=${token}`;
    const missing = "00000000-0000-4000-8000-000000000099";

    const requests: Array<[string, string, unknown?]> = [
      ["GET", `/api/projects/${missing}`],
      ["PATCH", `/api/projects/${missing}`, { name: "Missing" }],
      ["DELETE", `/api/projects/${missing}`],
      ["GET", `/api/tasks/${missing}`],
      ["PATCH", `/api/tasks/${missing}`, { title: "Missing" }],
      ["DELETE", `/api/tasks/${missing}`],
      ["GET", `/api/tasks/${missing}/comments`],
      ["POST", `/api/tasks/${missing}/comments`, { content: "Hello" }],
      ["GET", `/api/tasks/${missing}/logs`],
      ["GET", `/api/users/${missing}`],
      ["PATCH", `/api/users/${missing}`, { name: "Missing" }],
      ["DELETE", `/api/users/${missing}`],
      ["PATCH", `/api/users/${missing}/role`, { role: "worker" }],
      ["PATCH", `/api/meetings/${missing}`, { title: "Missing" }],
      ["DELETE", `/api/meetings/${missing}`],
    ];

    for (const [method, path, body] of requests) {
      const response = await request(path, method, cookie, body);
      expect(response.status, `${method} ${path}`).toBe(404);
    }
  });
});
