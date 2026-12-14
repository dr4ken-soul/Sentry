import { describe, expect, it } from "vitest";
import { auth, AUTH_BASE_PATH } from "./auth.server";

describe("auth route mounting", () => {
  it("serves the auth API at the path the application mounts", async () => {
    expect(AUTH_BASE_PATH).toBe("/auth");
  });

  it("answers a session lookup at the mounted base path instead of 404", async () => {
    const response = await auth.handler(new Request("http://localhost/auth/get-session"));
    expect(response.status).toBe(200);
    // Better Auth answers an unauthenticated session lookup with a null body.
    await expect(response.json()).resolves.toBeNull();
  });

  it("rejects the unmounted default Better Auth path", async () => {
    const response = await auth.handler(new Request("http://localhost/api/auth/get-session"));
    expect(response.status).toBe(404);
  });
});