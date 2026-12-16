import { createApp, toNodeListener } from "h3";
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import register from "~~/server/api/auth/register.post";
import login from "~~/server/api/auth/login.post";
import me from "~~/server/api/auth/me.get";
import logout from "~~/server/api/auth/logout.post";

const credentials = {
  name: "Anna Smith",
  email: "anna@test.local",
  password: "secret123",
};

describe("auth HTTP endpoints with PostgreSQL", () => {
  const app = createApp();
  app.use("/api/auth/register", register);
  app.use("/api/auth/login", login);
  app.use("/api/auth/me", me);
  app.use("/api/auth/logout", logout);

  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    server = createServer(toNodeListener(app));
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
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

  it("registers through HTTP and persists the default worker role", async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const user = await response.json();

    expect(response.status).toBe(200);
    expect(user).toMatchObject({
      name: credentials.name,
      email: credentials.email,
      role: "worker",
    });
    expect(user).not.toHaveProperty("passwordHash");
  });

  it("validates registration input before writing to the database", async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...credentials, email: "not-an-email" }),
    });

    expect(response.status).toBe(400);
  });

  it("rejects duplicate registrations with 409", async () => {
    const body = JSON.stringify(credentials);
    await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });

    expect(response.status).toBe(409);
  });

  it("logs in, authorizes /me with its cookie, and clears the cookie on logout", async () => {
    await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: credentials.email,
        password: credentials.password,
      }),
    });
    const setCookie = loginResponse.headers.get("set-cookie");
    const tokenCookie = setCookie?.match(/auth_token=[^;]+/)?.[0];

    expect(loginResponse.status).toBe(200);
    expect(tokenCookie).toBeTruthy();

    const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: tokenCookie! },
    });
    expect(meResponse.status).toBe(200);
    expect(await meResponse.json()).toMatchObject({ email: credentials.email });

    const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { cookie: tokenCookie! },
    });
    expect(logoutResponse.status).toBe(200);
    expect(await logoutResponse.json()).toEqual({ success: true });
    expect(logoutResponse.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("rejects invalid credentials and unauthenticated /me requests", async () => {
    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: credentials.email,
        password: "wrong-password",
      }),
    });
    const meResponse = await fetch(`${baseUrl}/api/auth/me`);

    expect(loginResponse.status).toBe(401);
    expect(meResponse.status).toBe(401);
  });
});
