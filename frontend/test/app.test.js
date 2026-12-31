// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

let router;
let user;
let calls;
let answers;
let app;

/** Opens the version with accounts at an address, with a stand-in for the API. */
async function open(path) {
  history.replaceState({}, "", path);
  vi.resetModules(); // the session is remembered in a module
  ({ router } = await import("../src/router.js"));
  ({ user } = await import("../src/session.js"));
  const { default: FreshApp } = await import("../src/App.vue");
  app = mount(FreshApp, { global: { plugins: [router] }, attachTo: document.body });
  await router.isReady();
  await flushPromises();
}

const RESUMES = [{ id: "1", title: "CV", template: "classic", accent: "#1f5fae", updatedAt: "2026-01-02T03:04:05Z" }];

beforeEach(() => {
  calls = [];
  answers = {
    "GET /auth/me": () => Response.json({ email: "ada@example.org" }),
    "GET /resumes": () => Response.json(RESUMES),
    "GET /auth/options": () => Response.json({ registration: true }),
  };
  vi.stubGlobal("fetch", async (url, { method, body }) => {
    const call = `${method} ${url.replace("/api", "")}`;
    calls.push([call, body && JSON.parse(body)]);
    return answers[call]?.() ?? Response.json({ error: `No answer for ${call}` }, { status: 500 });
  });
  vi.stubGlobal("confirm", () => true);
});

afterEach(() => {
  app?.unmount();
  vi.unstubAllGlobals();
});

const signedOut = () => (answers["GET /auth/me"] = () => Response.json({ error: "Sign in first" }, { status: 401 }));
const button = label => app.findAll("button").find(node => node.text() === label);
const fill = (label, value) => {
  const field = app.findAll("label").find(node => node.text().startsWith(label));
  return field.find("input").setValue(value);
};
const submit = async label => {
  await button(label)
    .element.closest("form")
    .dispatchEvent(new Event("submit", { cancelable: true }));
  await flushPromises();
};

test("signed out: private pages lead to sign in, About stays open", async () => {
  signedOut();
  await open("/");
  expect(router.currentRoute.value.path).toBe("/sign-in");
  expect(button("Sign out")).toBeUndefined();
  await router.push("/about");
  expect(router.currentRoute.value.path).toBe("/about");
});

test("signs in and shows why it failed", async () => {
  signedOut();
  await open("/sign-in");
  answers["POST /auth/login"] = () => Response.json({ error: "Wrong email or password" }, { status: 401 });
  await app.find("input[type=email]").setValue("ada@example.org");
  await app.find("input[type=password]").setValue("secret password");
  await app.find("form").trigger("submit");
  await flushPromises();
  expect(app.find("[role=alert]").text()).toBe("Wrong email or password");

  answers["POST /auth/login"] = () => Response.json({ email: "ada@example.org" });
  await app.find("form").trigger("submit");
  await flushPromises();
  expect(calls.find(([call]) => call === "POST /auth/login")[1]).toEqual({
    email: "ada@example.org",
    password: "secret password",
  });
  expect(user.value.email).toBe("ada@example.org");
  expect(router.currentRoute.value.path).toBe("/");
});

test("signed in: sign-in pages lead to the dashboard, which lists résumés", async () => {
  await open("/register");
  expect(router.currentRoute.value.path).toBe("/");
  expect(app.find(".resumes").text()).toContain("CV");
  expect(app.find(".resumes").text()).toContain("Classic template");
});

test("deletes a résumé and reports a failure", async () => {
  await open("/");
  await button("Delete").trigger("click");
  await flushPromises();
  expect(app.find("[role=alert]").text()).toContain("DELETE /resumes/1");

  answers["DELETE /resumes/1"] = () => new Response(null, { status: 204 });
  answers["GET /resumes"] = () => Response.json([]);
  await button("Delete").trigger("click");
  await flushPromises();
  expect(app.find("[role=alert]").exists()).toBe(false);
  expect(app.find(".empty").exists()).toBe(true);
});

async function choose(content, name) {
  const input = app.find("input[type=file]");
  Object.defineProperty(input.element, "files", { value: [new File([content], name)], configurable: true });
  await input.trigger("change");
}

test("import explains files that are not résumés", async () => {
  await open("/");
  await choose("not json", "CV.json");
  await vi.waitFor(() => expect(app.find("[role=alert]").text()).toBe("That file is not valid JSON."));
  await choose('{"format":"resuvue-backup"}', "my.json");
  await vi.waitFor(() => expect(app.find("[role=alert]").text()).toContain("Restore it under Settings"));
});

test("settings: theme and the account of whoever is signed in", async () => {
  await open("/settings");
  expect(app.text()).toContain("Signed in as ada@example.org");
  for (const theme of ["dark", "light", "system"]) {
    await app.find(`input[value=${theme}]`).setValue();
    expect(document.documentElement.dataset.theme).toBe(theme);
    expect(localStorage.getItem("resuvue-theme")).toBe(theme);
  }
  await choose("not a backup", "my.backup");
  await vi.waitFor(() => expect(app.find("[role=alert]").text()).toBe("That file is not a ResuVue backup."));
});

test("settings: signed out, there is no backup or account", async () => {
  signedOut();
  await open("/settings");
  expect(app.find("h1").text()).toBe("Settings");
  expect(button("Download backup")).toBeUndefined();
  expect(app.text()).not.toContain("Signed in as");
});

test("deletes the account with its password", async () => {
  await open("/settings");
  answers["DELETE /auth/me"] = () => new Response(null, { status: 204 });
  await fill("Password, to delete", "secret password");
  await submit("Delete account");
  expect(calls.find(([call]) => call === "DELETE /auth/me")[1]).toEqual({ password: "secret password" });
  expect(router.currentRoute.value.path).toBe("/sign-in");
});

test("What's new and the policies show this repository's files, without links to other sites", async () => {
  await open("/about/whats-new");
  await vi.waitFor(() => expect(app.find(".prose").text()).toContain("Résumé editor"));
  await router.push("/about/privacy");
  await vi.waitFor(() => expect(app.find(".prose").text()).toContain("Who holds your data"));
  expect(app.findAll("h1")).toHaveLength(1);
  expect(app.findAll(".prose a")).toHaveLength(0);
  await router.push("/about/licence");
  await vi.waitFor(() => expect(app.find("main").text()).toContain("MIT License"));
});

test("signs out", async () => {
  await open("/");
  answers["POST /auth/logout"] = () => new Response(null, { status: 204 });
  await button("Sign out").trigger("click");
  await flushPromises();
  expect(router.currentRoute.value.path).toBe("/sign-in");
});

test("a server that cannot be reached is explained", async () => {
  await open("/");
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("failed")));
  await button("Delete").trigger("click");
  await flushPromises();
  expect(app.find("[role=alert]").text()).toContain("Cannot reach the server");
});

test("creates an account and an imported résumé opens in the editor", async () => {
  signedOut();
  await open("/register");
  answers["POST /auth/register"] = () => Response.json({ email: "ada@example.org" }, { status: 201 });
  await app.find("input[type=email]").setValue("ada@example.org");
  await app.find("input[type=password]").setValue("secret password");
  await app.find("form").trigger("submit");
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe("/"));

  answers["POST /resumes"] = () => Response.json({ id: "2" }, { status: 201 });
  await choose('{"basics":{"name":"Ada"}}', "My CV.json");
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe("/resumes/2"));
  expect(calls.find(([call]) => call === "POST /resumes")[1]).toEqual({
    title: "My CV",
    document: { basics: { name: "Ada" } },
  });
});

test("an error page from a proxy is explained instead of shown", async () => {
  await open("/");
  answers["DELETE /resumes/1"] = () => new Response("<h1>502 Bad Gateway</h1>", { status: 502 });
  await button("Delete").trigger("click");
  await flushPromises();
  expect(app.find("[role=alert]").text()).toBe("The server is not responding. Try again shortly.");
});

test("changes the password and signs out other devices", async () => {
  await open("/settings");
  await fill("Current password", "secret password");
  await fill("New password", "a brand new password");
  answers["PUT /auth/password"] = () => Response.json({ error: "Wrong password" }, { status: 403 });
  await submit("Change password");
  expect(app.find("[role=alert]").text()).toBe("Wrong password");

  answers["PUT /auth/password"] = () => new Response(null, { status: 204 });
  await submit("Change password");
  expect(calls.at(-1)[1]).toEqual({ password: "secret password", newPassword: "a brand new password" });
  expect(app.text()).toContain("Your password is changed");

  for (const [signedOut, text] of [
    [0, "not signed in anywhere else"],
    [1, "1 other device."],
    [2, "2 other devices."],
  ]) {
    answers["POST /auth/logout-others"] = () => Response.json({ signedOut });
    await button("Sign out other devices").trigger("click");
    await flushPromises();
    expect(app.text()).toContain(text);
  }
});

test("a server that is closed to new accounts does not offer one", async () => {
  signedOut();
  await open("/sign-in");
  expect(app.text()).toContain("Create an account");
  app.unmount();
  answers["GET /auth/options"] = () => Response.json({ registration: false });
  await open("/sign-in");
  expect(app.text()).not.toContain("Create an account");
  await router.push("/register");
  await flushPromises();
  expect(app.text()).toContain("does not accept new accounts");
  expect(app.find("form").exists()).toBe(false);
});

test("a PDF is saved under the server's name for it and a refusal is shown", async () => {
  const names = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
    names.push(this.download);
  });
  URL.createObjectURL = () => "blob:pdf";
  URL.revokeObjectURL = () => {};
  await open("/");
  const pdf = header => () => new Response("%PDF-", { headers: { "Content-Disposition": header } });
  for (const header of [
    "attachment; filename=Plain.pdf",
    `attachment; filename="CV.pdf"`,
    `attachment; filename="Zo?.pdf"; filename*=UTF-8''Zo%C3%AB.pdf`,
  ]) {
    answers["GET /resumes/1/pdf"] = pdf(header);
    await button("Download PDF").trigger("click");
    await flushPromises();
  }
  expect(names).toEqual(["Plain.pdf", "CV.pdf", "Zoë.pdf"]);

  answers["GET /resumes/1/pdf"] = () => Response.json({ error: "Too long" }, { status: 413 });
  await button("Download PDF").trigger("click");
  await flushPromises();
  expect(app.find("[role=alert]").text()).toBe("Too long");
  expect(names).toHaveLength(3);
  vi.restoreAllMocks();
});
