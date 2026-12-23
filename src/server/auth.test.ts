import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { USER_ROLE } from "@/lib/auth/roles";

import { auth } from "./auth";
import { db } from "./db";
import * as schema from "./db/schema";

// The real schema in a database that lives in memory, for as long as the tests run.
vi.mock("./db", async () => {
  const memory = drizzle(new PGlite(), { schema: await import("./db/schema") });
  await migrate(memory, { migrationsFolder: "drizzle" });
  return { db: memory };
});

const ORIGIN = "http://localhost:4321";

/** Sends a request like a browser does. */
function send(path: string, body: object, cookie = "") {
  return auth.handler(
    new Request(`${ORIGIN}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, cookie },
      body: JSON.stringify(body),
    })
  );
}

const signUp = (username: string, cookie?: string) =>
  send(
    "/sign-up/email",
    { username, name: username, email: `${username}@example.com`, password: "correct-horse" },
    cookie
  );

/** The cookies a response sets, as the next request sends them. */
const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

const names = async () =>
  (await db.query.user.findMany({ columns: { username: true } })).map((user) => user.username);

/** Lets an administrator create an invite. */
async function createInvite(admin: string, maxUses = 1) {
  const { message } = await auth.api.createInvite({
    body: { role: USER_ROLE, maxUses, expiresIn: 3600, senderResponse: "token" },
    headers: new Headers({ cookie: admin }),
  });
  return message;
}

describe("signing up", () => {
  let admin: string;

  beforeEach(async () => {
    await db.delete(schema.invite);
    await db.delete(schema.user);
    admin = cookiesOf(await signUp("first"));
  });

  it("makes the first account an administrator", async () => {
    expect(await db.query.user.findFirst()).toMatchObject({ username: "first", role: "admin" });
  });

  it("needs an invite after that", async () => {
    expect((await signUp("second")).status).toBe(403);
    expect(await names()).toEqual(["first"]);
  });

  it("works once with an invite for one", async () => {
    const invited = cookiesOf(await send("/invite/activate", { token: await createInvite(admin) }));

    await signUp("second", invited);
    expect((await signUp("third", invited)).status).toBe(403);
    expect(await names()).toEqual(["first", "second"]);
  });

  it("isn't fooled by a cookie nobody signed", async () => {
    const token = await createInvite(admin);

    for (const value of ["", "anything", token, `${token}.c2lnbmF0dXJl`]) {
      const cookie = `better-auth.invite_token=${value}; invite_token=${value}`;
      expect((await signUp("second", cookie)).status).toBe(403);
    }
    expect(await names()).toEqual(["first"]);
  });

  it("isn't possible with an invite that expired or was deleted in the meantime", async () => {
    const invited = cookiesOf(await send("/invite/activate", { token: await createInvite(admin) }));

    await db.update(schema.invite).set({ expiresAt: new Date(0) });
    expect((await signUp("second", invited)).status).toBe(403);
    await db.delete(schema.invite);
    expect((await signUp("second", invited)).status).toBe(403);
    expect(await names()).toEqual(["first"]);
  });

  it("leaves the role of an administrator who opens an invite alone", async () => {
    const token = await createInvite(admin);

    // Signed in while opening it, in both ways there are.
    expect((await send("/invite/activate", { token }, admin)).status).toBe(400);
    const link = new Request(`${ORIGIN}/api/auth/invite/${token}?callbackURL=/`, {
      headers: { cookie: admin },
    });
    expect((await auth.handler(link)).status).toBe(400);
    // Signed out, but coming back after.
    const invited = cookiesOf(await send("/invite/activate", { token }));
    const signIn = { email: "first@example.com", password: "correct-horse" };
    expect((await send("/sign-in/email", signIn, invited)).ok).toBe(true);

    expect(await db.query.user.findFirst()).toMatchObject({ role: "admin" });
    expect(await db.query.invite.findMany()).toHaveLength(1);
  });
});
