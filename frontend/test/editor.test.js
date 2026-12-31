// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { normaliseDocument } from "@resuvue/shared";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { sampleDocument } from "../../shared/test/fixtures.js";
import EditorPage from "../src/pages/EditorPage.vue";
import ResumePreview from "../src/components/ResumePreview.vue";

let leave;
vi.mock("vue-router", () => ({ onBeforeRouteLeave: guard => (leave = guard) }));

let puts;
let respond;
let page;

beforeEach(async () => {
  vi.useFakeTimers();
  puts = [];
  respond = body => Response.json({ revision: body.revision + 1 });
  vi.stubGlobal("fetch", async (url, { method, body }) => {
    if (method === "PUT") {
      puts.push(JSON.parse(body));
      return respond(puts.at(-1));
    }
    return Response.json({ id: "1", title: "CV", revision: 1, document: normaliseDocument(sampleDocument) });
  });
  page = mount(EditorPage, { props: { id: "1" } });
  await flushPromises();
});

afterEach(() => {
  page.unmount();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const field = label =>
  page
    .findAll("label")
    .find(node => node.text().startsWith(label))
    .find("input");
const settle = async () => {
  await vi.advanceTimersByTimeAsync(1000);
  await flushPromises();
};

test("typing updates the preview at once and saves once after a pause", async () => {
  await field("Full name").setValue("Ada");
  await field("Full name").setValue("Ada Example");
  expect(page.find(".paper h1").text()).toBe("Ada Example");
  expect(puts).toHaveLength(0);
  await settle();
  expect(puts).toHaveLength(1);
  expect(puts[0]).toMatchObject({ revision: 1, document: { basics: { name: "Ada Example" } } });
  expect(page.find("[role=status]").text()).toBe("Saved");

  await field("Phone").setValue("123");
  await settle();
  expect(puts[1].revision).toBe(2);
});

test("a failed save is shown and tried again with the next change", async () => {
  respond = () => Response.json({ error: "Changed in another tab" }, { status: 409 });
  await field("Full name").setValue("Ada");
  await settle();
  expect(page.find("[role=alert]").text()).toBe("Changed in another tab");
  expect(page.find("[role=status]").text()).toBe("Not saved");
  respond = body => Response.json({ revision: body.revision + 1 });
  await field("Full name").setValue("Ada E");
  await settle();
  expect(page.find("[role=alert]").exists()).toBe(false);
});

test("sections can be reordered with the arrow buttons", async () => {
  const headings = () => page.findAll(".paper h2").map(node => node.text());
  expect(headings().slice(0, 2)).toEqual(["Experience", "Education"]);
  await page.find('[aria-label="Move Experience down"]').trigger("click");
  expect(headings().slice(0, 2)).toEqual(["Education", "Experience"]);
});

test("items can be added and removed", async () => {
  const add = page.findAll("button").find(node => node.text() === "Add language");
  await add.trigger("click");
  await field("Language").setValue("Welsh");
  await page.find('[aria-label="Remove language 2"]').trigger("click");
  expect(page.find(".paper").text()).not.toContain("German");
  expect(page.find(".paper").text()).toContain("Welsh");
});

test("every tab opens", async () => {
  for (const [tab, text] of Object.entries({ Design: "Template", Insights: "Skill heatmap", Content: "About you" })) {
    await page
      .findAll(".tabs button")
      .find(node => node.text() === tab)
      .trigger("click");
    expect(page.find(".panel").text()).toContain(text);
  }
});

test("the preview never links to a script", () => {
  const document = normaliseDocument({ basics: { url: "javascript:alert(1)" } });
  const preview = mount(ResumePreview, { props: { document } });
  expect(preview.find("a").exists()).toBe(false);
  expect(preview.text()).toContain("javascript:alert(1)");
});

const button = label => page.findAll("button").find(node => node.text() === label);
const paper = () => page.find(".paper").text();

test("a custom section can be added, filled in, hidden and removed", async () => {
  await button("Add a custom section").trigger("click");
  const section = () => page.findAll(".section").at(-1);
  await section().find(".section-bar input").setValue("Talks");
  await section().find(".item input").setValue("Vue in practice");
  expect(paper()).toContain("Talks");
  expect(paper()).toContain("Vue in practice");

  await section().find("input[type=checkbox]").setValue(false);
  expect(paper()).not.toContain("Talks");
  await settle();
  expect(puts.at(-1).document.meta.resuvue.sections.at(-1)).toMatchObject({ title: "Talks", visible: false });

  vi.stubGlobal("confirm", () => false);
  await button("Remove section").trigger("click");
  expect(section().text()).toContain("Talks");
  vi.stubGlobal("confirm", () => true);
  await button("Remove section").trigger("click");
  expect(section().text()).not.toContain("Talks");
});

test("a list is typed one item per line", async () => {
  const achievements = page.findAll("label").find(node => node.text().startsWith("Achievements"));
  await achievements.find("textarea").setValue("First\nSecond\n");
  const bullets = page.find(".paper .entry").findAll("li");
  expect(bullets.map(node => node.text())).toEqual(["First", "Second"]);
});

test("dates and addresses that cannot be read are pointed out, but kept", async () => {
  await field("Website").setValue("not an address");
  await field("Start").setValue("May 2024");
  expect(page.findAll(".problem").map(node => node.text())).toEqual([
    "Enter a web address, such as example.org",
    "Use a year or a year and month, such as 2024-05",
  ]);
  await settle();
  expect(puts.at(-1).document.work[0].startDate).toBe("May 2024");
  await field("Start").setValue("2024-05");
  expect(page.findAll(".problem")).toHaveLength(1);
});

test("the template and colour change the preview and are saved", async () => {
  await button("Design").trigger("click");
  await page.find("input[value=modern]").setValue();
  await page.find('input[value="#0f766e"]').setValue();
  expect(page.find(".paper-modern aside").text()).toContain("Contact");
  expect(page.find(".paper").attributes("style")).toContain("#0f766e");
  await settle();
  expect(puts.at(-1).document.meta.resuvue).toMatchObject({ template: "modern", accent: "#0f766e" });
});

test("leaving saves first and asks only when that fails", async () => {
  const confirm = vi.fn(() => false);
  vi.stubGlobal("confirm", confirm);
  await field("Full name").setValue("Ada");
  expect(await leave()).toBe(true);
  expect(puts).toHaveLength(1);
  expect(confirm).not.toHaveBeenCalled();

  respond = () => Response.json({ error: "Server problem" }, { status: 500 });
  await field("Full name").setValue("Ada E");
  expect(await leave()).toBe(false);
  expect(confirm).toHaveBeenCalledOnce();
});

test("closing the tab gives a warning only while something is unsaved", async () => {
  const closing = () => !dispatchEvent(new Event("beforeunload", { cancelable: true }));
  expect(closing()).toBe(false);
  await field("Full name").setValue("Ada");
  expect(closing()).toBe(true);
  await settle();
  expect(closing()).toBe(false);
});

test("typing while a save is on its way is saved too, with the next revision", async () => {
  let answer;
  respond = () => new Promise(resolve => (answer = resolve));
  await field("Full name").setValue("First");
  await settle();
  await field("Full name").setValue("Second");
  respond = body => Response.json({ revision: body.revision + 1 });
  answer(Response.json({ revision: 2 }));
  await settle();
  expect(puts.map(({ revision, document }) => [revision, document.basics.name])).toEqual([
    [1, "First"],
    [2, "Second"],
  ]);
});
