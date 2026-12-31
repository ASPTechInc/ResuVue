// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Runs the API against a real PostgreSQL database. Start one with `npm run db`.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { sampleDocument } from "../../shared/test/fixtures.js";
import { createApp } from "../src/app.js";
import { connect } from "../src/database.js";

// Never DATABASE_URL: the tests must not touch a database that someone uses
const TEST_DATABASE = process.env.TEST_DATABASE_URL ?? "postgres://resuvue:resuvue@127.0.0.1:5432/resuvue_test";
const db = connect(TEST_DATABASE);
const servers = [];

async function listen(config) {
  const server = createApp(db, { secureCookies: false, authLimit: 1000, ...config }).listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  servers.push(server);
  return `http://127.0.0.1:${server.address().port}`;
}

let base;

/** A browser stand-in that remembers its session cookie. */
function client(origin = base) {
  let cookie = "";
  return async (method, path, body, headers = {}) => {
    const response = await fetch(`${origin}/api${path}`, {
      method,
      headers: { cookie, ...(body && { "Content-Type": "application/json" }), ...headers },
      body: body && JSON.stringify(body),
    });
    const [setCookie] = response.headers.getSetCookie();
    if (setCookie) cookie = setCookie.split(";")[0];
    const type = response.headers.get("content-type") ?? "";
    const data = type.includes("json") ? await response.json() : Buffer.from(await response.arrayBuffer());
    return { status: response.status, headers: response.headers, data };
  };
}

const password = "correct horse battery";
async function newUser() {
  const request = client();
  const email = `${randomUUID()}@example.org`;
  assert.equal((await request("POST", "/auth/register", { email, password })).status, 201);
  return { request, email };
}

before(async () => {
  await db.migrate().catch(error => {
    throw new Error("No test database. Start one with `npm run db` or set TEST_DATABASE_URL.", { cause: error });
  });
  base = await listen();
});

after(async () => {
  for (const server of servers) server.close();
  await db.sequelize.close();
});

test("register, sign out and sign in", async () => {
  const { request, email } = await newUser();
  assert.deepEqual((await request("GET", "/auth/me")).data, { email });
  assert.equal((await request("POST", "/auth/logout")).status, 204);
  assert.equal((await request("GET", "/auth/me")).status, 401);

  assert.equal((await request("POST", "/auth/login", { email, password: "wrong password" })).status, 401);
  assert.equal((await request("POST", "/auth/login", { email: "nobody@example.org", password })).status, 401);
  const login = await request("POST", "/auth/login", { email: email.toUpperCase(), password });
  assert.equal(login.status, 200);
  assert.match(login.headers.get("set-cookie"), /HttpOnly; SameSite=Lax/);
});

test("registration rejects duplicate emails, bad emails and short passwords", async () => {
  const { request, email } = await newUser();
  assert.equal((await request("POST", "/auth/register", { email, password })).status, 409);
  assert.equal((await request("POST", "/auth/register", { email: "nope", password })).status, 400);
  assert.equal((await request("POST", "/auth/register", { email: "a@example.org", password: "short" })).status, 400);
  assert.equal((await request("POST", "/auth/register")).status, 400);
});

test("passwords and session tokens are not stored as they are", async () => {
  const { email } = await newUser();
  const user = await db.User.findOne({ where: { email } });
  assert.match(user.passwordHash, /^scrypt:/);
  const session = await db.Session.findOne({ where: { userId: user.id } });
  assert.match(session.tokenHash, /^[0-9a-f]{64}$/);
});

test("sign-in attempts are limited", async () => {
  const request = client(await listen({ authLimit: 2 }));
  const attempt = () => request("POST", "/auth/login", { email: "x@example.org", password });
  assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
});

test("requests from other sites are blocked", async () => {
  const { request } = await newUser();
  const post = origin => request("POST", "/resumes", { title: "CV" }, { origin });
  assert.equal((await post("https://evil.example")).status, 403);
  assert.equal((await post("null")).status, 403);
  assert.equal((await post(base)).status, 201);
});

test("create, save, list and delete a résumé", async () => {
  const { request } = await newUser();
  assert.equal((await request("POST", "/resumes", { title: " " })).status, 400);
  const { data: created } = await request("POST", "/resumes", { title: "CV", document: sampleDocument });
  assert.equal(created.document.basics.name, sampleDocument.basics.name);

  const document = structuredClone(created.document);
  document.meta.resuvue.template = "modern";
  document.meta.resuvue.sections.reverse();
  const save = revision => request("PUT", `/resumes/${created.id}`, { title: "New name", document, revision });
  assert.deepEqual((await save(1)).data, { revision: 2 });
  assert.equal((await save(1)).status, 409); // another tab with the old revision

  const { data: loaded } = await request("GET", `/resumes/${created.id}`);
  assert.deepEqual(loaded.document, document);
  const { data: list } = await request("GET", "/resumes");
  assert.deepEqual([list.length, list[0].title, list[0].template], [1, "New name", "modern"]);

  assert.equal((await request("DELETE", `/resumes/${created.id}`)).status, 204);
  assert.equal((await request("GET", `/resumes/${created.id}`)).status, 404);
});

test("imports JSON Resume files: nulls are fine, unknown properties dropped, wrong types refused", async () => {
  const { request } = await newUser();
  const create = document => request("POST", "/resumes", { title: "Import", document });
  const { data, status } = await create({ basics: { name: "A\u0000B", phone: null }, work: null, hobby: "x" });
  assert.equal(status, 201);
  assert.equal(data.document.basics.name, "AB");
  assert.equal(data.document.basics.phone, "");
  assert.equal("hobby" in data.document, false);
  assert.equal((await create({ work: "nope" })).status, 400);
  assert.equal((await create([])).status, 400);
});

test("nobody can reach another user's résumé", async () => {
  const [owner, stranger] = [await newUser(), await newUser()];
  const { data: resume } = await owner.request("POST", "/resumes", { title: "Private" });
  const { data: version } = await owner.request("POST", `/resumes/${resume.id}/versions`, { label: "v" });
  const { data: other } = await stranger.request("POST", "/resumes", { title: "Other" });
  const path = `/resumes/${resume.id}`;
  const body = { title: "Mine now", document: {}, revision: 1 };
  for (const [method, url, data] of [
    ["GET", path],
    ["PUT", path, body],
    ["DELETE", path],
    ["GET", `${path}/pdf`],
    ["GET", `${path}/versions`],
    ["POST", `${path}/versions`, { label: "x" }],
    ["POST", `${path}/versions/${version.id}/restore`],
    ["GET", `${path}/versions/${version.id}`],
    ["DELETE", `${path}/versions/${version.id}`],
    // Through one of their résumés
    ["POST", `/resumes/${other.id}/versions/${version.id}/restore`],
    ["GET", `/resumes/${other.id}/versions/${version.id}`],
    ["DELETE", `/resumes/${other.id}/versions/${version.id}`],
  ]) {
    assert.equal((await stranger.request(method, url, data)).status, 404, `${method} ${url}`);
    assert.equal((await client()(method, url, data)).status, 401, `${method} ${url} signed out`);
  }
  assert.equal((await owner.request("GET", path)).data.title, "Private");
});

test("versions can be saved, restored and deleted; restoring keeps the current draft", async () => {
  const { request } = await newUser();
  const { data: resume } = await request("POST", "/resumes", { title: "CV", document: { basics: { name: "Before" } } });
  const versions = `/resumes/${resume.id}/versions`;
  const { data: version } = await request("POST", versions, { label: "First" });

  const document = { ...resume.document, basics: { ...resume.document.basics, name: "After" } };
  await request("PUT", `/resumes/${resume.id}`, { title: "CV", document, revision: 1 });
  const { data: restored } = await request("POST", `${versions}/${version.id}/restore`);
  assert.equal(restored.document.basics.name, "Before");
  assert.equal(restored.revision, 3);
  const { data: opened } = await request("GET", `${versions}/${version.id}`);
  assert.deepEqual([opened.label, opened.document.basics.name], ["First", "Before"]);

  const { data: list } = await request("GET", versions);
  assert.deepEqual(
    list.map(({ label }) => label),
    ["Before restoring “First”", "First"],
  );
  const { data: undone } = await request("POST", `${versions}/${list[0].id}/restore`);
  assert.equal(undone.document.basics.name, "After");
  assert.equal((await request("DELETE", `${versions}/${version.id}`)).status, 204);
  assert.equal((await request("POST", `${versions}/not-an-id/restore`)).status, 404);
});

test("downloads a PDF with a safe file name", async () => {
  const { request } = await newUser();
  const { data: resume } = await request("POST", "/resumes", { title: 'Zoë / "CV"\r\n', document: sampleDocument });
  const { data, headers } = await request("GET", `/resumes/${resume.id}/pdf`);
  assert.equal(headers.get("content-type"), "application/pdf");
  assert.match(headers.get("content-disposition"), /^attachment; filename=/);
  assert.equal(data.subarray(0, 5).toString(), "%PDF-");
});

test("deleting an account needs the password and deletes everything", async () => {
  const { request, email } = await newUser();
  const { data: resume } = await request("POST", "/resumes", { title: "CV" });
  await request("POST", `/resumes/${resume.id}/versions`, { label: "v" });
  assert.equal((await request("DELETE", "/auth/me", { password: "wrong password" })).status, 403);
  assert.equal((await request("DELETE", "/auth/me", { password })).status, 204);
  assert.equal(await db.User.count({ where: { email } }), 0);
  assert.equal(await db.Resume.count({ where: { id: resume.id } }), 0);
  assert.equal(await db.Version.count({ where: { resumeId: resume.id } }), 0);
});

test("errors are JSON and do not reveal details", async () => {
  const request = client();
  assert.deepEqual(await request("GET", "/nope").then(({ status, data }) => [status, data]), [
    404,
    { error: "Not found" },
  ]);
  const response = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{oops",
  });
  assert.deepEqual([response.status, await response.json()], [400, { error: "Invalid request" }]);
});

test("a new database gets every table once, however often the server starts", async () => {
  const name = `resuvue_test_${randomUUID().replaceAll("-", "")}`;
  await db.sequelize.query(`CREATE DATABASE ${name}`);
  const url = new URL(TEST_DATABASE);
  url.pathname = name;
  const fresh = connect(url.href);
  try {
    await Promise.all([fresh.migrate(), fresh.migrate()]); // two servers starting together
    await fresh.migrate();
    assert.equal(await fresh.User.count(), 0);
    const [migrations] = await fresh.sequelize.query("SELECT name FROM migrations");
    assert.deepEqual(migrations, [{ name: "001-initial" }]);
  } finally {
    await fresh.sequelize.close();
    await db.sequelize.query(`DROP DATABASE ${name}`);
  }
});

test("an expired session no longer works and is cleared at the next sign-in", async () => {
  const { request, email } = await newUser();
  const user = await db.User.findOne({ where: { email } });
  await db.Session.update({ expiresAt: new Date(Date.now() - 1000) }, { where: { userId: user.id } });
  assert.equal((await request("GET", "/auth/me")).status, 401);
  assert.equal((await request("POST", "/auth/login", { email, password })).status, 200);
  assert.equal(await db.Session.count({ where: { userId: user.id } }), 1);
});

test("signing out ends the session itself, not only the cookie", async () => {
  const { request, email } = await newUser();
  const user = await db.User.findOne({ where: { email } });
  await request("POST", "/auth/logout");
  assert.equal(await db.Session.count({ where: { userId: user.id } }), 0);
});

test("in production the session cookie is only sent over HTTPS", async () => {
  const request = client(await listen({ secureCookies: true }));
  const { headers } = await request("POST", "/auth/register", { email: `${randomUUID()}@example.org`, password });
  assert.match(headers.get("set-cookie"), /; Secure/);
});

test("an account has a limited number of résumés and a résumé of versions", async () => {
  const { request, email } = await newUser();
  const { data: resume } = await request("POST", "/resumes", { title: "CV" });
  const { document } = resume;
  const { id: userId } = await db.User.findOne({ where: { email } });
  await db.Resume.bulkCreate(Array.from({ length: 99 }, () => ({ userId, title: "CV", document })));
  await db.Version.bulkCreate(Array.from({ length: 100 }, () => ({ resumeId: resume.id, label: "v", document })));

  assert.equal((await request("POST", "/resumes", { title: "One too many" })).status, 409);
  const versions = `/resumes/${resume.id}/versions`;
  assert.equal((await request("POST", versions, { label: "One too many" })).status, 409);
  // Restoring needs room for a copy of the draft. Without it, the draft must stay as it was.
  const { data: list } = await request("GET", versions);
  assert.equal((await request("POST", `${versions}/${list[0].id}/restore`)).status, 409);
  assert.equal((await request("GET", `/resumes/${resume.id}`)).data.revision, 1);
});

test("two saves at the same moment cannot both succeed", async () => {
  const { request } = await newUser();
  const { data: resume } = await request("POST", "/resumes", { title: "CV" });
  const save = title => request("PUT", `/resumes/${resume.id}`, { title, document: resume.document, revision: 1 });
  const answers = await Promise.all([save("A"), save("B")]);
  assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409]);
});

test("a résumé over 1 MB is refused", async () => {
  const { request } = await newUser();
  const { status, data } = await request("POST", "/resumes", {
    title: "CV",
    document: { junk: "x".repeat(1_100_000) },
  });
  assert.deepEqual([status, data], [413, { error: "The résumé is too large" }]);
});

test("the API reports its health and its answers are private and protected", async () => {
  const { status, data, headers } = await client()("GET", "/health");
  assert.deepEqual([status, data], [200, { status: "ok" }]);
  assert.equal(headers.get("cache-control"), "no-store");
  assert.match(headers.get("content-security-policy"), /default-src 'self'/);
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-powered-by"), null);
});

test("sign-up can be closed, which leaves existing accounts working", async () => {
  const { email } = await newUser();
  const request = client(await listen({ allowRegistration: false }));
  assert.deepEqual((await request("GET", "/auth/options")).data, { registration: false });
  const other = { email: `${randomUUID()}@example.org`, password };
  assert.equal((await request("POST", "/auth/register", other)).status, 403);
  assert.equal(await db.User.count({ where: { email: other.email } }), 0);
  assert.equal((await request("POST", "/auth/login", { email, password })).status, 200);
  assert.deepEqual((await client()("GET", "/auth/options")).data, { registration: true });
});

test("changing the password needs the old one and signs out every other device", async () => {
  const { request, email } = await newUser();
  const other = client();
  await other("POST", "/auth/login", { email, password });
  const change = (old, newPassword) => request("PUT", "/auth/password", { password: old, newPassword });
  assert.equal((await change("wrong password", "a brand new password")).status, 403);
  assert.equal((await change(password, "short")).status, 400);
  assert.equal((await other("GET", "/auth/me")).status, 200);

  assert.equal((await change(password, "a brand new password")).status, 204);
  assert.equal((await request("GET", "/auth/me")).status, 200);
  assert.equal((await other("GET", "/auth/me")).status, 401);
  assert.equal((await other("POST", "/auth/login", { email, password })).status, 401);
  assert.equal((await other("POST", "/auth/login", { email, password: "a brand new password" })).status, 200);
  assert.equal((await client()("PUT", "/auth/password", { password, newPassword: password })).status, 401);
});

test("signing out other devices keeps this one and everyone else signed in", async () => {
  const [{ request, email }, stranger] = [await newUser(), await newUser()];
  const others = [client(), client()];
  for (const other of others) await other("POST", "/auth/login", { email, password });
  assert.deepEqual((await request("POST", "/auth/logout-others")).data, { signedOut: 2 });
  assert.equal((await request("GET", "/auth/me")).status, 200);
  for (const other of others) assert.equal((await other("GET", "/auth/me")).status, 401);
  assert.equal((await stranger.request("GET", "/auth/me")).status, 200);
});

test("a full account can save but not add anything", async () => {
  const request = client(await listen({ maxStorage: 1 }));
  await request("POST", "/auth/register", { email: `${randomUUID()}@example.org`, password });
  const { data: resume, status } = await request("POST", "/resumes", { title: "CV" });
  assert.equal(status, 201);
  assert.match((await request("POST", "/resumes", { title: "Another" })).data.error, /account is full/);
  assert.equal((await request("POST", `/resumes/${resume.id}/versions`, { label: "v" })).status, 409);
  const body = { title: "Shorter", document: resume.document, revision: 1 };
  assert.equal((await request("PUT", `/resumes/${resume.id}`, body)).status, 200);
});

test("a résumé that is too much work for a PDF is refused while the server keeps answering", async () => {
  const request = client(await listen({ pdf: { timeout: 1500 } }));
  await request("POST", "/auth/register", { email: `${randomUUID()}@example.org`, password });
  const work = Array(90).fill({ position: "x", highlights: Array(100).fill("a b c d e f g h ".repeat(5)) });
  const { data: huge } = await request("POST", "/resumes", { title: "Huge", document: { work } });
  const { data: normal } = await request("POST", "/resumes", { title: "Normal", document: sampleDocument });

  let finished = false;
  const pdf = request("GET", `/resumes/${huge.id}/pdf`).finally(() => (finished = true));
  await new Promise(resolve => setTimeout(resolve, 300));
  assert.equal((await request("GET", `/resumes/${normal.id}/pdf`)).status, 429); // one at a time
  assert.equal((await request("GET", "/health")).status, 200);
  assert.equal(finished, false);
  const { status, data } = await pdf;
  assert.deepEqual([status, /too long/.test(data.error)], [413, true]);
});
