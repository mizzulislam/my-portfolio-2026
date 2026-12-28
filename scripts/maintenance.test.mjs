import { test } from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { readProjectContent } from "../src/features/projects/projectContent.ts";
import { migrateBlocks, normalizeLegacyBlocks } from "../src/features/projects/blockMigration.ts";
import { validBlocks } from "../src/features/projects/blockValidation.ts";
import { parsePortfolioRows, validateProjectDocuments } from "../src/lib/api/portfolioRows.ts";
import { DEFAULT_WORK_DESK as desk } from "../src/features/work-experience/workDeskContent.ts";
import { getSubpageReturnTarget, writeHomeReturnSnapshot } from "../src/lib/homeReturnState.ts";

test("breadcrumbs restore matching positions without overriding another section or mode", (t) => {
  const storage = new Map();
  globalThis.window = { sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) } };
  t.after(() => { delete globalThis.window; });

  const target = "/#certifications";
  const focus = { focusCertificateLink: true };
  assert.equal(getSubpageReturnTarget(target, focus).to, target);
  writeHomeReturnSnapshot({ mode: "analyst", sectionId: "certifications", scrollY: 950, sectionOffset: 8 });
  const matching = getSubpageReturnTarget(target, focus);
  assert.equal(matching.state.focusCertificateLink, true);
  assert.equal(matching.state.explicitSectionTarget, undefined);
  assert.deepEqual(getSubpageReturnTarget("/?mode=seni"), {
    to: "/?mode=seni", state: { explicitSectionTarget: true },
  });
  writeHomeReturnSnapshot({ mode: "analyst", sectionId: "my-projects", scrollY: 640, sectionOffset: 24 });
  assert.deepEqual(getSubpageReturnTarget(target, focus), {
    to: target, state: { ...focus, explicitSectionTarget: true },
  });
  const project = getSubpageReturnTarget("/#my-projects", { projectId: "42" });
  assert.equal(project.to, "/#my-projects");
  assert.equal(project.state.projectId, "42");
  assert.equal(project.state.explicitSectionTarget, undefined);
});

const block = { id: "intro", type: "text", data: { html: "<p>Teks lama</p>" } };
const frame = { x: -2, y: 33, w: 850, h: 420, style: { backgroundColor: "#fff" } };

test("legacy prose and HTML survive the project reader", () => {
  for (const raw of ["  <p>Bahasa Indonesia</p>", "[Catatan] artikel"]) {
    assert.equal(readProjectContent(raw).blocks[0].data.html, raw);
  }
  assert.deepEqual(readProjectContent("").blocks, []);
  assert.deepEqual(readProjectContent(JSON.stringify([block])).blocks, [block]);
});

test("block migration is idempotent and does not move custom or canvas items", () => {
  const position = { ...frame, rotation: -15 };
  delete position.style;
  const canvas = { ...block, id: "overlay", position, container: "canvas" };
  const legacy = [canvas, block, { id: "line", type: "divider", data: {} }];
  const snapshot = structuredClone(legacy);
  const result = migrateBlocks(legacy, 720);
  assert.deepEqual(legacy, snapshot);
  assert.deepEqual(result[0], canvas);
  assert.deepEqual(result[1].position, { x: 0, y: 44, w: 720, h: 48 });
  assert.equal(result[2].position.y, 112);
  assert.deepEqual(migrateBlocks(result), result);
  assert.deepEqual(normalizeLegacyBlocks(result, 800), result);
  assert.deepEqual(normalizeLegacyBlocks([block], 720), [result[1]]);
  const doc = { frame, blocks: result, specsLayout: "hidden" };
  assert.deepEqual(readProjectContent(JSON.stringify(doc)), doc);
});

test("incomplete or unsupported Studio documents cannot be saved as plain text", () => {
  for (const raw of ['{"blocks":[', '[{"id":', '{"blocks":null}', '[null]',
    JSON.stringify([block,block]), JSON.stringify([{...block,type:"unknown"}]),
    JSON.stringify({blocks:[block],frame:{...frame,w:0}})]) {
    assert.throws(() => readProjectContent(raw));
  }
  assert.equal(validBlocks([{...block,position:{...frame,x:NaN}}]), false);
  assert.equal(validBlocks([{...block,type:"grid",data:{items:[null]}}]), false);
  assert.equal(validBlocks([{...block,type:"table",data:{headers:["A"],rows:[[{}]]}}]), false);
});

test("API rejects invalid rows, including damaged translations, before caching them", () => {
  const project = {id:"p", title:"P", tags:["A"], short_title:null, revision:2, order:0};
  assert.deepEqual(parsePortfolioRows("projects", [project]), [project]);
  for (const data of [{}, [null], [{...project, revision:0}], [{...project,tags:["x",3]}],
    [{...project,detailed_content_id:'{"blocks":['}]]) {
    assert.throws(() => parsePortfolioRows("projects",data));
  }
  for(const table of ["soft_skills","skills","hard_skills","cert_categories"]) {
    assert.throws(() => parsePortfolioRows(table,[{id:"a",name:{}}]));
    assert.equal(parsePortfolioRows(table,[{id:"s",name:"S",order:null}]).length,1);
  }
  assert.throws(() => parsePortfolioRows("certifications",[{id:2,title:"B"}]));
});

test("check both localizations before a write without changing the supplied document", () => {
  const table = { id:"t", type:"table", data:{headers:["Nama"],rows:[["Contoh"]],rowHeights:[40]} };
  const grid = { id:"g", type:"grid", data:{items:[{title:"Kiri",body:"teks lama"}]} };
  const raw = JSON.stringify({blocks:[table,grid],frame});
  assert.doesNotThrow(() => validateProjectDocuments({detailed_content:raw}));
  assert.deepEqual(readProjectContent(raw).blocks, [table,grid]);
  assert.throws(() => validateProjectDocuments({detailed_content:raw,detailed_content_id:"[{}]"}));
  assert.throws(() => validateProjectDocuments({detailed_content:[]}));
});

test("dynamic local images for work desk, portraits and branding resolve", () => {
  const urls = [...Object.values(desk.assets), ...desk.notes.map(n=>n.avatar), ...desk.stickers.map(s=>s.image)];
  for (const id of [1,2]) {
    for(const suffix of ["", "-approach-540"]) urls.push(`/assets/portfolio/izzul-${id}${suffix}.webp`);
  }
  for(const mode of ["dark","light"]) urls.push(`/assets/creative-ledger/brand/${mode}-mode-logo.svg`);
  for(const url of urls) assert.ok(statSync("public"+decodeURIComponent(url)).size > 0,url);
});
